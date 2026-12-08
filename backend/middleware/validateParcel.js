const validateParcel = (req, res, next) => {
  const { originHubId, destinationCity, weightKg, serviceType } = req.body;
  const errors = [];

  if (!originHubId || typeof originHubId !== 'string' || !originHubId.trim()) {
    errors.push('Origin hub is required');
  }

  if (!destinationCity || typeof destinationCity !== 'string' || !destinationCity.trim()) {
    errors.push('Destination city is required');
  }

  const parsedWeight = Number(weightKg);
  if (weightKg === undefined || weightKg === null || Number.isNaN(parsedWeight)) {
    errors.push('Weight in kg must be a valid number');
  } else if (parsedWeight < 0.1 || parsedWeight > 30) {
    errors.push('Weight must be between 0.1 kg and 30 kg');
  }

  if (serviceType !== undefined && !['standard', 'express'].includes(serviceType)) {
    errors.push('Service type must be either standard or express');
  }

  if (errors.length > 0) {
    return res.status(400).json({ message: errors.join('. ') });
  }

  return next();
};

module.exports = validateParcel;
