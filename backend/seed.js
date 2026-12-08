const bcrypt = require('bcryptjs');
const Hub = require('./models/Hub');
const Customer = require('./models/Customer');

const seedInitialData = async () => {
  const hubCount = await Hub.countDocuments();
  if (hubCount === 0) {
    await Hub.insertMany([
      {
        name: 'Mumbai Central Hub',
        city: 'Mumbai',
        pincode: '400001',
        isOperational: true,
      },
      {
        name: 'Delhi North Hub',
        city: 'New Delhi',
        pincode: '110001',
        isOperational: true,
      },
      {
        name: 'Bengaluru Tech Park Hub',
        city: 'Bengaluru',
        pincode: '560001',
        isOperational: true,
      },
      {
        name: 'Pune Maintenance Hub',
        city: 'Pune',
        pincode: '411001',
        isOperational: false, // Inactive hub as required by Task 4
      },
    ]);
    console.log('Seeded 4 default hubs (including 1 inactive hub)');
  }

  // Seed demo customer and agent accounts if not present
  const demoUsers = [
    {
      name: 'Demo Customer',
      email: 'customer@swiftparcel.com',
      password: 'password123',
      phone: '9876543210',
      role: 'customer',
    },
    {
      name: 'Demo Agent',
      email: 'agent@swiftparcel.com',
      password: 'password123',
      phone: '9876500001',
      role: 'agent',
    },
  ];

  for (const user of demoUsers) {
    const exists = await Customer.findOne({ email: user.email });
    if (!exists) {
      const hashedPassword = await bcrypt.hash(user.password, 10);
      await Customer.create({
        ...user,
        password: hashedPassword,
      });
      console.log(`Seeded ${user.role}: ${user.email}`);
    }
  }
};

if (require.main === module) {
  require('dotenv').config();
  const connectDB = require('./config/db');
  connectDB()
    .then(seedInitialData)
    .then(() => {
      console.log('Seeding complete');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seeding error:', err);
      process.exit(1);
    });
}

module.exports = seedInitialData;
