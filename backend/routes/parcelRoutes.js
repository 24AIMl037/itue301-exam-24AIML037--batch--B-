const express = require('express');
const {
  createParcel,
  getMyParcels,
  cancelParcel,
  updateParcelStatus,
} = require('../controllers/parcelController');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateParcel = require('../middleware/validateParcel');

const router = express.Router();

router.post('/', authGuard, validateParcel, createParcel);
router.get('/my', authGuard, getMyParcels);
router.patch('/:id/cancel', authGuard, cancelParcel);
router.patch('/:id/status', authGuard, authorize('agent', 'admin'), updateParcelStatus);

module.exports = router;
