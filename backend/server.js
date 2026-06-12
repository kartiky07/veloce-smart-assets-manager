require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const { MongoMemoryServer } = require('mongodb-memory-server');

// Import models for seeding
const User = require('./models/User');
const Asset = require('./models/Asset');
const AuditLog = require('./models/AuditLog');

// Import routes
const authRoutes = require('./routes/auth');
const assetRoutes = require('./routes/assets');
const bookingRoutes = require('./routes/bookings');
const analyticsRoutes = require('./routes/analytics');
const notificationRoutes = require('./routes/notifications');

const app = express();
const PORT = process.env.PORT || 5001;

// Middlewares
app.use(cors({
  origin: '*', // Allow all origins for development simplicity
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());

// Connect to MongoDB middleware for serverless environment
app.use(async (req, res, next) => {
  try {
    await connectDb();
    next();
  } catch (err) {
    console.error('Database connection middleware error:', err);
    res.status(500).json({ error: 'Database connection failed' });
  }
});

// Request logging middleware
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/assets', assetRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/notifications', notificationRoutes);

// Base route
app.get('/', (req, res) => {
  res.json({ message: 'Smart Asset Management API is running.' });
});

// Seed data function
const seedDatabase = async () => {
  try {
    // 1. Seed Admin User
    const adminCount = await User.countDocuments({ role: 'ADMIN' });
    if (adminCount === 0) {
      console.log('Seeding default Admin user...');
      const salt = await bcrypt.genSalt(10);
      const password_hash = await bcrypt.hash('AdminPass123!', salt);
      
      const admin = new User({
        name: 'System Administrator',
        email: 'admin@assets.com',
        password_hash,
        role: 'ADMIN'
      });
      await admin.save();
      
      await AuditLog.create({
        action: 'DB_SEED',
        details: 'Seeded default admin user: admin@assets.com'
      });
      console.log('Default Admin seeded successfully (admin@assets.com / AdminPass123!)');
    }

    // 2. Seed default Assets
    const hasDSLR = await Asset.findOne({ name: 'Canon EOS 5D Mark IV DSLR Camera' });
    if (!hasDSLR) {
      console.log('Force cleaning and seeding default Assets (DSLR, lights, audio, costumes, props, recording, infrastructure)...');
      await Asset.deleteMany({});
      const defaultAssets = [
        {
          name: 'Canon EOS 5D Mark IV DSLR Camera',
          category: 'Camera',
          description: 'High-performance DSLR camera with a 30.4 Megapixel full-frame sensor and 4K video recording.',
          imageUrl: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?q=80&w=500&auto=format&fit=crop',
          totalQuantity: 6,
          availableQuantity: 6,
          status: 'Active'
        },
        {
          name: 'Studio Lighting Equipment - Aputure Nova P300c',
          category: 'Lighting',
          description: '300W RGBWW LED Soft Light Panel providing customizable hues, saturated colors, and clean white light.',
          imageUrl: 'https://images.unsplash.com/photo-1506157786151-b8491531f063?q=80&w=500&auto=format&fit=crop',
          totalQuantity: 4,
          availableQuantity: 4,
          status: 'Active'
        },
        {
          name: 'Audio System - JBL Professional Speakers',
          category: 'Audio',
          description: 'High-fidelity portable powered speakers and dual subwoofers for professional concert-grade audio.',
          imageUrl: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?q=80&w=500&auto=format&fit=crop',
          totalQuantity: 3,
          availableQuantity: 3,
          status: 'Active'
        },
        {
          name: 'Costumes - Vintage Royal Velvet Gown',
          category: 'Costumes',
          description: 'Luxurious velvet costume set, detailed with gold lace trim for theatrical drama performances.',
          imageUrl: 'https://images.unsplash.com/photo-1585487000160-6ebcfceb0d03?q=80&w=500&auto=format&fit=crop',
          totalQuantity: 2,
          availableQuantity: 2,
          status: 'Active'
        },
        {
          name: 'Stage Prop - Antique Baroque Chair',
          category: 'Props',
          description: 'Classic carved mahogany stage chair with plush red upholstery, ideal for stage props.',
          imageUrl: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?q=80&w=500&auto=format&fit=crop',
          totalQuantity: 5,
          availableQuantity: 5,
          status: 'Active'
        },
        {
          name: 'Recording Equipment - Zoom H8 Multi-Track Recorder',
          category: 'Audio',
          description: 'Handy multi-track field recorder featuring 8 input channels and interchangeable capsule system.',
          imageUrl: 'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?q=80&w=500&auto=format&fit=crop',
          totalQuantity: 8,
          availableQuantity: 8,
          status: 'Active'
        },
        {
          name: 'Event Infrastructure - Trussing & Rigging Set',
          category: 'Other',
          description: 'Heavy-duty aluminum truss rigging components for mounting concert overhead lights and backdrops.',
          imageUrl: 'https://images.unsplash.com/photo-1475721027785-f74eccf877e2?q=80&w=500&auto=format&fit=crop',
          totalQuantity: 2,
          availableQuantity: 2,
          status: 'Active'
        }
      ];

      await Asset.insertMany(defaultAssets);
      await AuditLog.create({
        action: 'DB_SEED',
        details: 'Seeded required assets list: DSLR, Lighting, Audio, Costumes, Props, Recording, Trussing'
      });
      console.log('Required assets seeded successfully.');
    }
  } catch (error) {
    console.error('Database seeding failed:', error);
  }
};

// Connect to MongoDB
let mongod = null;

async function connectDb() {
  if (mongoose.connection.readyState >= 1) return;
  let dbUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/asset_management';
  
  try {
    console.log(`Connecting to MongoDB at ${dbUri}...`);
    // Connect with a 2-second timeout to check if local server is active
    await mongoose.connect(dbUri, { serverSelectionTimeoutMS: 2000 });
    console.log('MongoDB connection established successfully.');
  } catch (err) {
    console.warn('Local MongoDB connection failed. Starting in-memory MongoDB fallback...');
    try {
      mongod = await MongoMemoryServer.create();
      dbUri = mongod.getUri();
      console.log(`Connecting to In-Memory MongoDB at ${dbUri}...`);
      await mongoose.connect(dbUri);
      console.log('In-Memory MongoDB connection established successfully.');
    } catch (memErr) {
      console.error('Failed to start In-Memory MongoDB server:', memErr);
      process.exit(1);
    }
  }

  await seedDatabase();
}

const startServer = async () => {
  await connectDb();
  const { startScheduler } = require('./services/notificationScheduler');
  startScheduler();
  app.listen(PORT, () => {
    console.log(`Backend server is running on port ${PORT}`);
  });
};

if (require.main === module) {
  startServer();
}

module.exports = app;
