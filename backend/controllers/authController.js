const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Customer = require('../models/Customer');

const signToken = (customer) => {
  return jwt.sign(
    { id: customer._id, role: customer.role },
    process.env.JWT_SECRET,
    { expiresIn: '1h' }
  );
};

const formatSafeCustomer = (customer) => ({
  _id: customer._id,
  name: customer.name,
  email: customer.email,
  phone: customer.phone,
  role: customer.role,
  createdAt: customer.createdAt,
});

// POST /api/v1/auth/register
const register = async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required' });
    }

    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    // Always force role to 'customer', ignoring any role sent by client
    const customer = await Customer.create({
      name,
      email,
      password: hashedPassword,
      phone: phone || '',
      role: 'customer',
    });

    const token = signToken(customer);

    return res.status(201).json({
      message: 'Registration successful',
      token,
      customer: formatSafeCustomer(customer),
    });
  } catch (error) {
    return next(error);
  }
};

// POST /api/v1/auth/login
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const customer = await Customer.findOne({ email: String(email).toLowerCase().trim() }).select(
      '+password'
    );

    if (!customer) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const isMatch = await bcrypt.compare(password, customer.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const token = signToken(customer);

    return res.status(200).json({
      message: 'Login successful',
      token,
      customer: formatSafeCustomer(customer),
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = { register, login };
