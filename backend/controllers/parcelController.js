const crypto = require('crypto');
const Parcel = require('../models/Parcel');
const Hub = require('../models/Hub');
const Customer = require('../models/Customer');
const parcelEvents = require('../events/parcelEvents');

const NEXT_ALLOWED_STATUS = {
  booked: 'in-transit',
  'in-transit': 'out-for-delivery',
  'out-for-delivery': 'delivered',
};

const calculateCharge = (weightKg, serviceType) => {
  const base = 50 + 20 * Number(weightKg);
  const total = serviceType === 'express' ? base * 1.5 : base;
  return Math.round(total);
};

const generateTrackingId = () => {
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `SWP-${datePart}-${randomPart}`;
};

// POST /api/v1/parcels
const createParcel = async (req, res, next) => {
  try {
    const { originHubId, destinationCity, weightKg, serviceType = 'standard' } = req.body;

    const hub = await Hub.findById(originHubId);
    if (!hub) {
      return res.status(404).json({ message: 'Selected origin hub does not exist' });
    }

    if (!hub.isOperational) {
      return res.status(400).json({
        message: `Hub "${hub.name}" is currently inactive and cannot accept bookings`,
      });
    }

    const customer = await Customer.findById(req.user.id);
    if (!customer) {
      return res.status(401).json({ message: 'Customer account not found' });
    }

    const charge = calculateCharge(weightKg, serviceType);
    const trackingId = generateTrackingId();

    const parcel = await Parcel.create({
      trackingId,
      customerId: req.user.id,
      originHubId: hub._id,
      destinationCity: destinationCity.trim(),
      weightKg: Number(weightKg),
      serviceType,
      charge,
      status: 'booked',
    });

    const populatedParcel = await Parcel.findById(parcel._id)
      .populate('originHubId', 'name city pincode isOperational')
      .populate('customerId', 'name email phone');

    // Emit non-blocking background event for asynchronous notification
    parcelEvents.emit('parcel-booked', {
      trackingId: parcel.trackingId,
      destinationCity: parcel.destinationCity,
      email: customer.email,
    });

    return res.status(201).json({
      message: 'Parcel booked successfully',
      parcel: populatedParcel,
    });
  } catch (error) {
    return next(error);
  }
};

// GET /api/v1/parcels/my
const getMyParcels = async (req, res, next) => {
  try {
    const parcels = await Parcel.find({ customerId: req.user.id })
      .populate('originHubId', 'name city pincode isOperational')
      .populate('customerId', 'name email phone')
      .sort({ createdAt: -1 });

    return res.status(200).json({ parcels });
  } catch (error) {
    return next(error);
  }
};

// PATCH /api/v1/parcels/:id/cancel
const cancelParcel = async (req, res, next) => {
  try {
    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) {
      return res.status(404).json({ message: 'Parcel not found' });
    }

    const isOwner = parcel.customerId.toString() === req.user.id;
    const isStaff = ['agent', 'admin'].includes(req.user.role);
    if (!isOwner && !isStaff) {
      return res.status(403).json({ message: 'You are not allowed to cancel this parcel' });
    }

    if (parcel.status !== 'booked') {
      return res.status(400).json({
        message: `Only parcels with status "booked" can be cancelled (current status: "${parcel.status}")`,
      });
    }

    parcel.status = 'cancelled';
    await parcel.save();

    const populatedParcel = await Parcel.findById(parcel._id)
      .populate('originHubId', 'name city pincode isOperational')
      .populate('customerId', 'name email phone');

    return res.status(200).json({
      message: 'Parcel cancelled successfully',
      parcel: populatedParcel,
    });
  } catch (error) {
    return next(error);
  }
};

// PATCH /api/v1/parcels/:id/status
const updateParcelStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!status) {
      return res.status(400).json({ message: 'New parcel status is required' });
    }

    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) {
      return res.status(404).json({ message: 'Parcel not found' });
    }

    const expectedNext = NEXT_ALLOWED_STATUS[parcel.status];
    if (!expectedNext) {
      return res.status(400).json({
        message: `Parcel is already in terminal status "${parcel.status}" and cannot be updated`,
      });
    }

    if (status !== expectedNext) {
      return res.status(400).json({
        message: `Invalid status transition from "${parcel.status}" to "${status}". Next allowed status is "${expectedNext}".`,
      });
    }

    parcel.status = status;
    await parcel.save();

    const populatedParcel = await Parcel.findById(parcel._id)
      .populate('originHubId', 'name city pincode isOperational')
      .populate('customerId', 'name email phone');

    return res.status(200).json({
      message: 'Parcel status updated successfully',
      parcel: populatedParcel,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  createParcel,
  getMyParcels,
  cancelParcel,
  updateParcelStatus,
};
