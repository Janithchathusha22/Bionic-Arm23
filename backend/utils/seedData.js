const mongoose = require('mongoose');
const User = require('../models/User');
const Product = require('../models/Product');
const connectDB = require('../config/db');

// Admin credentials - These will be displayed to the user
const ADMIN_CREDENTIALS = {
  username: 'admin',
  email: 'admin@bionicarm.com',
  password: 'admin123',
  role: 'admin',
  firstName: 'System',
  lastName: 'Administrator'
};

// Sample products data
const sampleProducts = [
  {
    productId: 'BA-001',
    name: 'Pro Bionic Arm MK-1',
    description: 'The Pro Bionic Arm MK-1 represents the pinnacle of prosthetic technology. Featuring advanced myoelectric sensors, this state-of-the-art bionic arm provides intuitive control and natural movement. With 14 degrees of freedom and AI-powered grip adjustment, users can perform delicate tasks with precision. The lightweight carbon fiber construction ensures all-day comfort while maintaining durability. Includes wireless charging, smartphone app integration, and customizable grip patterns.',
    shortDescription: 'Advanced myoelectric bionic arm with 14 degrees of freedom',
    price: 24999,
    originalPrice: 29999,
    category: 'bionic-arm',
    mainImage: '/uploads/products/bionic-arm-1.jpg',
    images: ['/uploads/products/bionic-arm-1.jpg', '/uploads/products/bionic-arm-2.jpg'],
    specifications: {
      weight: '850g',
      material: 'Carbon Fiber & Titanium',
      dimensions: 'Standard Adult Size',
      warranty: '3 Years',
      batteryLife: '18 hours',
      connectivity: 'Bluetooth 5.0, WiFi'
    },
    features: [
      '14 Degrees of Freedom',
      'AI-Powered Grip Control',
      'Myoelectric Sensors',
      'Wireless Charging',
      'Smartphone App Integration',
      'Water Resistant (IP67)',
      'Customizable Grip Patterns'
    ],
    stock: 15,
    isFeatured: true,
    tags: ['premium', 'myoelectric', 'ai-powered']
  },
  {
    productId: 'BA-002',
    name: 'Essential Bionic Arm',
    description: 'The Essential Bionic Arm offers reliable prosthetic functionality at an accessible price point. Designed for everyday use, this bionic arm features 6 degrees of freedom and responsive myoelectric control. The durable polymer construction withstands daily wear while maintaining a lightweight profile. Perfect for users seeking quality prosthetic solutions without premium pricing.',
    shortDescription: 'Reliable bionic arm with essential features',
    price: 12999,
    category: 'bionic-arm',
    mainImage: '/uploads/products/bionic-arm-2.jpg',
    images: ['/uploads/products/bionic-arm-2.jpg'],
    specifications: {
      weight: '950g',
      material: 'High-Grade Polymer',
      dimensions: 'Standard Adult Size',
      warranty: '2 Years',
      batteryLife: '12 hours',
      connectivity: 'Bluetooth 4.2'
    },
    features: [
      '6 Degrees of Freedom',
      'Myoelectric Control',
      'Durable Construction',
      'Easy Maintenance',
      'Quick Charge (2 hours)'
    ],
    stock: 25,
    isFeatured: true,
    tags: ['essential', 'affordable', 'reliable']
  },
  {
    productId: 'PH-001',
    name: 'Precision Prosthetic Hand',
    description: 'The Precision Prosthetic Hand delivers exceptional dexterity for fine motor tasks. With individual finger control and pressure-sensitive grip, this prosthetic hand enables users to write, type, and handle delicate objects with confidence. The anatomical design provides a natural appearance while the silicone coating ensures a secure grip.',
    shortDescription: 'High-dexterity prosthetic hand with individual finger control',
    price: 8999,
    originalPrice: 9999,
    category: 'prosthetic-hand',
    mainImage: '/uploads/products/bionic-arm-1.jpg',
    images: ['/uploads/products/bionic-arm-1.jpg', '/uploads/products/bionic-arm-2.jpg'],
    specifications: {
      weight: '520g',
      material: 'Medical-Grade Silicone & Aluminum',
      dimensions: 'Standard Adult Size',
      warranty: '2 Years',
      batteryLife: '10 hours',
      connectivity: 'Bluetooth 4.0'
    },
    features: [
      'Individual Finger Control',
      'Pressure-Sensitive Grip',
      'Anatomical Design',
      'Silicone Coating',
      'Quick-Release Mechanism'
    ],
    stock: 20,
    isFeatured: false,
    tags: ['prosthetic', 'hand', 'dexterity']
  },
  {
    productId: 'AC-001',
    name: 'Bionic Arm Charging Station',
    description: 'Keep your bionic arm powered with our dedicated charging station. Features fast wireless charging, LED status indicators, and a compact design perfect for home or office use. Compatible with all Bionic Arm models.',
    shortDescription: 'Wireless charging station for bionic arms',
    price: 299,
    category: 'accessories',
    mainImage: '/uploads/products/charger-1.jpg',
    images: ['/uploads/products/charger-1.jpg'],
    specifications: {
      weight: '450g',
      material: 'ABS Plastic',
      dimensions: '15cm x 15cm x 8cm',
      warranty: '1 Year',
      connectivity: 'USB-C Power Input'
    },
    features: [
      'Fast Wireless Charging',
      'LED Status Indicators',
      'Compact Design',
      'Universal Compatibility',
      'Overcharge Protection'
    ],
    stock: 50,
    isFeatured: false,
    tags: ['accessory', 'charger', 'essential']
  },
  {
    productId: 'AC-002',
    name: 'Protective Arm Sleeve',
    description: 'Protect your bionic investment with our premium protective sleeve. Made from durable, water-resistant material, this sleeve guards against scratches, impacts, and weather. Easy to install and remove for cleaning.',
    shortDescription: 'Protective sleeve for bionic arms',
    price: 149,
    category: 'accessories',
    mainImage: '/uploads/products/sleeve-1.jpg',
    images: ['/uploads/products/sleeve-1.jpg'],
    specifications: {
      weight: '120g',
      material: 'Neoprene & Nylon',
      dimensions: 'Universal Fit',
      warranty: '6 Months',
      connectivity: 'N/A'
    },
    features: [
      'Water-Resistant',
      'Impact Protection',
      'Easy Installation',
      'Machine Washable',
      'Universal Fit'
    ],
    stock: 100,
    isFeatured: false,
    tags: ['accessory', 'protection', 'sleeve']
  },
  {
    productId: 'SP-001',
    name: 'Servo Motor Replacement Kit',
    description: 'Professional-grade servo motor replacement kit for Bionic Arm models. Includes precision servo motors, mounting hardware, and detailed installation instructions. Recommended for technician installation.',
    shortDescription: 'Replacement servo motors for bionic arms',
    price: 599,
    category: 'spare-parts',
    mainImage: '/uploads/products/bionic-arm-1.jpg',
    images: ['/uploads/products/bionic-arm-1.jpg'],
    specifications: {
      weight: '200g',
      material: 'Metal Alloy',
      dimensions: 'Compact Size',
      warranty: '1 Year',
      connectivity: 'Internal Wiring'
    },
    features: [
      'High-Torque Motors',
      'Precision Control',
      'Complete Kit',
      'Installation Guide',
      'Quality Tested'
    ],
    stock: 30,
    isFeatured: false,
    tags: ['spare-parts', 'servo', 'repair']
  }
];

const seedData = async () => {
  try {
    // Connect to database
    await connectDB();

    console.log('\n' + '='.repeat(60));
    console.log('BIONIC ARM - DATABASE SEEDING');
    console.log('='.repeat(60) + '\n');

    // Clear existing data
    console.log('Clearing existing data...');
    await User.deleteMany({});
    await Product.deleteMany({});
    console.log('✓ Existing data cleared\n');

    // Create admin user
    console.log('Creating admin user...');
    const adminUser = await User.create(ADMIN_CREDENTIALS);
    console.log('✓ Admin user created successfully');
    console.log('\n' + '-'.repeat(60));
    console.log('ADMIN LOGIN CREDENTIALS:');
    console.log('-'.repeat(60));
    console.log(`Username: ${ADMIN_CREDENTIALS.username}`);
    console.log(`Email: ${ADMIN_CREDENTIALS.email}`);
    console.log(`Password: ${ADMIN_CREDENTIALS.password}`);
    console.log(`Role: ${ADMIN_CREDENTIALS.role}`);
    console.log('-'.repeat(60) + '\n');

    // Create sample products
    console.log('Creating sample products...');
    const createdProducts = [];
    
    for (const productData of sampleProducts) {
      const product = await Product.create({
        ...productData,
        createdBy: adminUser._id
      });
      createdProducts.push(product);
      console.log(`✓ Created: ${product.name} (${product.productId})`);
    }

    console.log(`\n✓ ${createdProducts.length} products created successfully\n`);

    // Create a sample regular user
    console.log('Creating sample regular user...');
    const regularUser = await User.create({
      username: 'john_doe',
      email: 'john@example.com',
      password: 'user123',
      role: 'user',
      firstName: 'John',
      lastName: 'Doe',
      phone: '+1-555-0123'
    });
    console.log('✓ Sample user created successfully');
    console.log('\n' + '-'.repeat(60));
    console.log('SAMPLE USER LOGIN CREDENTIALS:');
    console.log('-'.repeat(60));
    console.log(`Username: ${regularUser.username}`);
    console.log(`Email: ${regularUser.email}`);
    console.log(`Password: user123`);
    console.log(`Role: ${regularUser.role}`);
    console.log('-'.repeat(60) + '\n');

    console.log('='.repeat(60));
    console.log('DATABASE SEEDING COMPLETED SUCCESSFULLY!');
    console.log('='.repeat(60) + '\n');

    // Close database connection
    await mongoose.connection.close();
    console.log('Database connection closed.');
    process.exit(0);

  } catch (error) {
    console.error('\n✗ Error seeding data:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
};

// Run seeding if this file is executed directly
if (require.main === module) {
  seedData();
}

module.exports = seedData;
