const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const connectDB = require('./config/db');
const { errorHandler, notFound } = require('./middleware/errorHandler');

// Import routes
const userRoutes = require('./routes/userRoutes');
const productRoutes = require('./routes/productRoutes');
const cartRoutes = require('./routes/cartRoutes');
const chatbotRoutes = require('./routes/chatbotRoutes');
const orderRoutes = require('./routes/orderRoutes');
const bionicArmRoutes = require('./routes/bionicArmRoutes');

// Initialize Express app
const app = express();

// Connect to MongoDB
connectDB();

// Middleware
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:5173', 'http://localhost:4173'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static files for uploads
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/uploads', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Upload file not found'
  });
});

// Serve frontend static files (if frontend exists alongside backend)
const frontendPath = path.join(__dirname, '..', 'frontend');
if (fs.existsSync(frontendPath)) {
  app.use(express.static(frontendPath));

  // Serve favicon if present, otherwise return 204 to avoid 404 noise
  app.get('/favicon.ico', (req, res) => {
    const faviconPath = path.join(frontendPath, 'favicon.ico');
    if (fs.existsSync(faviconPath)) return res.sendFile(faviconPath);
    return res.status(204).end();
  });

  // Serve index.html for root requests
  app.get('/', (req, res) => {
    const indexPath = path.join(frontendPath, 'index.html');
    if (fs.existsSync(indexPath)) return res.sendFile(indexPath);
    return res.status(204).end();
  });
}

// Request logging middleware (development)
if (process.env.NODE_ENV === 'development') {
  app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
    next();
  });
}

// API Routes
app.use('/api/users', userRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/chatbot', chatbotRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/bionic-arm', bionicArmRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'Bionic Arm API is running',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// API Info endpoint
app.get('/api', (req, res) => {
  res.json({
    success: true,
    message: 'Welcome to Bionic Arm API',
    version: '1.0.0',
    endpoints: {
      users: '/api/users',
      products: '/api/products',
      cart: '/api/cart',
      orders: '/api/orders',
      bionicArm: '/api/bionic-arm',
      chatbot: '/api/chatbot',
      health: '/api/health'
    }
  });
});

// 404 Handler
app.use(notFound);

// Global Error Handler
app.use(errorHandler);

// Server configuration
const BASE_PORT = Number(process.env.PORT || 5000);
const HOST = process.env.HOST || 'localhost';
const MAX_PORT_RETRIES = Number(process.env.MAX_PORT_RETRIES || 5);
let server;

const logServerStart = (port) => {
  console.log('\n' + '='.repeat(70));
  console.log('  BIONIC ARM - BACKEND SERVER');
  console.log('='.repeat(70));
  console.log(`  Server running on: http://${HOST}:${port}`);
  console.log(`  Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`  Database: MongoDB (${process.env.MONGO_URI || 'mongodb://localhost:27017/bionicarm'})`);
  console.log('='.repeat(70));
  console.log('\n  Available Endpoints:');
  console.log(`  - API Base:      http://${HOST}:${port}/api`);
  console.log(`  - Health Check:  http://${HOST}:${port}/api/health`);
  console.log(`  - Users:         http://${HOST}:${port}/api/users`);
  console.log(`  - Products:      http://${HOST}:${port}/api/products`);
  console.log(`  - Cart:          http://${HOST}:${port}/api/cart`);
  console.log(`  - Orders:        http://${HOST}:${port}/api/orders`);
  console.log(`  - Bionic Arm:    http://${HOST}:${port}/api/bionic-arm`);
  console.log(`  - Chatbot:       http://${HOST}:${port}/api/chatbot`);
  console.log('='.repeat(70) + '\n');
};

const startServer = (port, attempt = 0) => {
  server = app.listen(port, () => {
    logServerStart(port);
  });

  server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
      const nextAttempt = attempt + 1;
      if (nextAttempt > MAX_PORT_RETRIES) {
        console.error(`\nPort ${port} is already in use and max retries (${MAX_PORT_RETRIES}) were exceeded.`);
        process.exit(1);
      }

      const nextPort = port + 1;
      console.warn(`\nPort ${port} is in use. Retrying on port ${nextPort}...`);
      startServer(nextPort, nextAttempt);
      return;
    }

    console.error('\nSERVER START ERROR');
    console.error(error);
    process.exit(1);
  });
};

startServer(BASE_PORT);

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  console.error('\nUNHANDLED REJECTION! Shutting down...');
  console.error(err.name, err.message);
  console.error(err.stack);

  if (server && server.listening) {
    server.close(() => {
      process.exit(1);
    });
    return;
  }

  process.exit(1);
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  console.error('\nUNCAUGHT EXCEPTION! Shutting down...');
  console.error(err.name, err.message);
  console.error(err.stack);
  process.exit(1);
});

// Graceful shutdown on SIGTERM
process.on('SIGTERM', () => {
  console.log('\nSIGTERM received. Shutting down gracefully...');

  if (server && server.listening) {
    server.close(() => {
      console.log('Process terminated');
    });
  }
});

module.exports = app;
