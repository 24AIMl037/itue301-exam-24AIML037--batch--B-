const Hub = require('../models/Hub');
const hubCache = require('../config/cache');

const HUB_CACHE_KEY = 'all_hubs';

// GET /api/v1/hubs
const getHubs = async (req, res, next) => {
  try {
    const cachedHubs = hubCache.get(HUB_CACHE_KEY);
    if (cachedHubs) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({ hubs: cachedHubs });
    }

    const hubs = await Hub.find().sort({ name: 1 }).lean();
    hubCache.set(HUB_CACHE_KEY, hubs);
    res.set('X-Cache', 'MISS');

    return res.status(200).json({ hubs });
  } catch (error) {
    return next(error);
  }
};

// PATCH /api/v1/hubs/:id
const updateHub = async (req, res, next) => {
  try {
    const { name, city, pincode, isOperational } = req.body;
    const updates = {};

    if (name !== undefined) updates.name = name;
    if (city !== undefined) updates.city = city;
    if (pincode !== undefined) updates.pincode = pincode;
    if (isOperational !== undefined) updates.isOperational = Boolean(isOperational);

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ message: 'No valid hub fields provided for update' });
    }

    const hub = await Hub.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });

    if (!hub) {
      return res.status(404).json({ message: 'Hub not found' });
    }

    // Invalidate cached hub list so the next GET reads fresh data from MongoDB
    hubCache.del(HUB_CACHE_KEY);

    return res.status(200).json({
      message: 'Hub updated successfully',
      hub,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = { getHubs, updateHub };
