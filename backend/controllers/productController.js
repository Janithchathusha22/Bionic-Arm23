const Product = require('../models/Product');
const { asyncHandler } = require('../middleware/errorHandler');
const path = require('path');
const fs = require('fs');

// @desc    Get all products
// @route   GET /api/products
// @access  Public
const getProducts = asyncHandler(async (req, res) => {
  const { 
    category, 
    search, 
    minPrice, 
    maxPrice, 
    sortBy = 'createdAt',
    order = 'desc',
    page = 1,
    limit = 10,
    isActive = 'true'
  } = req.query;

  // Build filter object
  const filter = {};
  
  if (category) filter.category = category;
  if (isActive === 'true') filter.isActive = true;
  if (isActive === 'false' && req.user?.role === 'admin') filter.isActive = false;
  
  if (minPrice || maxPrice) {
    filter.price = {};
    if (minPrice) filter.price.$gte = Number(minPrice);
    if (maxPrice) filter.price.$lte = Number(maxPrice);
  }

  if (search) {
    filter.$text = { $search: search };
  }

  // Build sort object
  const sortOptions = {};
  sortOptions[sortBy] = order === 'asc' ? 1 : -1;

  // Pagination
  const skip = (Number(page) - 1) * Number(limit);

  // Execute query
  const products = await Product.find(filter)
    .populate('createdBy', 'username')
    .populate('updatedBy', 'username')
    .sort(sortOptions)
    .skip(skip)
    .limit(Number(limit));

  // Get total count
  const total = await Product.countDocuments(filter);

  res.json({
    success: true,
    count: products.length,
    total,
    totalPages: Math.ceil(total / Number(limit)),
    currentPage: Number(page),
    data: products
  });
});

// @desc    Get single product
// @route   GET /api/products/:id
// @access  Public
const getProductById = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id)
    .populate('createdBy', 'username')
    .populate('updatedBy', 'username')
    .populate('reviews.user', 'username firstName lastName');

  if (product) {
    res.json({
      success: true,
      data: product
    });
  } else {
    res.status(404).json({
      success: false,
      message: 'Product not found'
    });
  }
});

// @desc    Get product by product ID
// @route   GET /api/products/product-id/:productId
// @access  Public
const getProductByProductId = asyncHandler(async (req, res) => {
  const product = await Product.findOne({ productId: req.params.productId.toUpperCase() })
    .populate('createdBy', 'username')
    .populate('updatedBy', 'username');

  if (product) {
    res.json({
      success: true,
      data: product
    });
  } else {
    res.status(404).json({
      success: false,
      message: 'Product not found'
    });
  }
});

// @desc    Create new product (Admin only)
// @route   POST /api/products
// @access  Private/Admin
const createProduct = asyncHandler(async (req, res) => {
  const {
    productId,
    name,
    description,
    shortDescription,
    price,
    originalPrice,
    category,
    subcategory,
    specifications,
    features,
    stock,
    tags,
    isFeatured
  } = req.body;

  // Check if product ID already exists
  const productExists = await Product.findOne({ productId: productId.toUpperCase() });
  
  if (productExists) {
    return res.status(400).json({
      success: false,
      message: 'Product with this ID already exists'
    });
  }

  // Handle image uploads
  let mainImage = '';
  let images = [];

  if (req.files) {
    // Handle single image upload
    if (req.file) {
      mainImage = `/uploads/products/${req.file.filename}`;
      images = [mainImage];
    }
    
    // Handle multiple images upload
    if (req.files.images) {
      images = req.files.images.map(file => `/uploads/products/${file.filename}`);
      mainImage = images[0];
    }
    
    // Handle mixed upload (mainImage + additionalImages)
    if (req.files.mainImage) {
      mainImage = `/uploads/products/${req.files.mainImage[0].filename}`;
      images = [mainImage];
    }
    if (req.files.additionalImages) {
      const additionalImages = req.files.additionalImages.map(file => `/uploads/products/${file.filename}`);
      images = [...images, ...additionalImages];
    }
  }

  // Parse features and tags if they are strings
  const parsedFeatures = typeof features === 'string' ? JSON.parse(features) : features;
  const parsedTags = typeof tags === 'string' ? JSON.parse(tags) : tags;
  const parsedSpecifications = typeof specifications === 'string' ? JSON.parse(specifications) : specifications;

  const product = await Product.create({
    productId: productId.toUpperCase(),
    name,
    description,
    shortDescription: shortDescription || '',
    price: Number(price),
    originalPrice: originalPrice ? Number(originalPrice) : null,
    mainImage,
    images,
    category,
    subcategory: subcategory || '',
    specifications: parsedSpecifications || {},
    features: parsedFeatures || [],
    stock: Number(stock) || 0,
    tags: parsedTags || [],
    isFeatured: isFeatured === 'true' || isFeatured === true,
    createdBy: req.userId
  });

  res.status(201).json({
    success: true,
    message: 'Product created successfully',
    data: product
  });
});

// @desc    Update product (Admin only)
// @route   PUT /api/products/:id
// @access  Private/Admin
const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);

  if (!product) {
    return res.status(404).json({
      success: false,
      message: 'Product not found'
    });
  }

  // Handle image uploads (support array or mixed fields)
  const resolveNewImages = () => {
    if (!req.files) return null;

    if (Array.isArray(req.files) && req.files.length > 0) {
      return req.files.map((file) => `/uploads/products/${file.filename}`);
    }

    if (req.files.images && req.files.images.length > 0) {
      return req.files.images.map((file) => `/uploads/products/${file.filename}`);
    }

    const mainImageFile = req.files.mainImage?.[0];
    const additionalImages = req.files.additionalImages || [];
    if (mainImageFile || additionalImages.length > 0) {
      const images = [];
      if (mainImageFile) {
        images.push(`/uploads/products/${mainImageFile.filename}`);
      }
      if (additionalImages.length > 0) {
        images.push(...additionalImages.map((file) => `/uploads/products/${file.filename}`));
      }
      return images;
    }

    return null;
  };

  const newImages = resolveNewImages();
  if (newImages && newImages.length > 0) {
    // Delete old images
    if (product.images && product.images.length > 0) {
      product.images.forEach((imagePath) => {
        const fullPath = path.join(__dirname, '..', imagePath);
        if (fs.existsSync(fullPath)) {
          fs.unlinkSync(fullPath);
        }
      });
    }

    product.images = newImages;
    product.mainImage = newImages[0];
  }

  // Parse JSON fields if they are strings
  const parseField = (field) => {
    if (typeof field === 'string') {
      try {
        return JSON.parse(field);
      } catch {
        return field;
      }
    }
    return field;
  };

  // Update fields
  product.name = req.body.name || product.name;
  product.description = req.body.description || product.description;
  product.shortDescription = req.body.shortDescription !== undefined ? req.body.shortDescription : product.shortDescription;
  product.price = req.body.price !== undefined ? Number(req.body.price) : product.price;
  product.originalPrice = req.body.originalPrice !== undefined ? (req.body.originalPrice ? Number(req.body.originalPrice) : null) : product.originalPrice;
  product.category = req.body.category || product.category;
  product.subcategory = req.body.subcategory !== undefined ? req.body.subcategory : product.subcategory;
  product.specifications = req.body.specifications ? parseField(req.body.specifications) : product.specifications;
  product.features = req.body.features ? parseField(req.body.features) : product.features;
  product.stock = req.body.stock !== undefined ? Number(req.body.stock) : product.stock;
  product.tags = req.body.tags ? parseField(req.body.tags) : product.tags;
  product.isActive = req.body.isActive !== undefined ? req.body.isActive === 'true' || req.body.isActive === true : product.isActive;
  product.isFeatured = req.body.isFeatured !== undefined ? req.body.isFeatured === 'true' || req.body.isFeatured === true : product.isFeatured;
  product.updatedBy = req.userId;

  const updatedProduct = await product.save();

  res.json({
    success: true,
    message: 'Product updated successfully',
    data: updatedProduct
  });
});

// @desc    Delete product (Admin only)
// @route   DELETE /api/products/:id
// @access  Private/Admin
const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);

  if (!product) {
    return res.status(404).json({
      success: false,
      message: 'Product not found'
    });
  }

  // Delete associated images
  if (product.images && product.images.length > 0) {
    product.images.forEach(imagePath => {
      const fullPath = path.join(__dirname, '..', imagePath);
      if (fs.existsSync(fullPath)) {
        fs.unlinkSync(fullPath);
      }
    });
  }

  await product.deleteOne();

  res.json({
    success: true,
    message: 'Product deleted successfully'
  });
});

// @desc    Add product review
// @route   POST /api/products/:id/reviews
// @access  Private
const addProductReview = asyncHandler(async (req, res) => {
  const { rating, comment } = req.body;
  const product = await Product.findById(req.params.id);

  if (!product) {
    return res.status(404).json({
      success: false,
      message: 'Product not found'
    });
  }

  // Check if user already reviewed
  const alreadyReviewed = product.reviews.find(
    review => review.user.toString() === req.userId.toString()
  );

  if (alreadyReviewed) {
    return res.status(400).json({
      success: false,
      message: 'You have already reviewed this product'
    });
  }

  // Add review
  const review = {
    user: req.userId,
    rating: Number(rating),
    comment
  };

  product.reviews.push(review);

  // Update rating average
  product.rating.count = product.reviews.length;
  product.rating.average = product.reviews.reduce((acc, item) => item.rating + acc, 0) / product.reviews.length;

  await product.save();

  res.status(201).json({
    success: true,
    message: 'Review added successfully',
    data: product
  });
});

// @desc    Get featured products
// @route   GET /api/products/featured
// @access  Public
const getFeaturedProducts = asyncHandler(async (req, res) => {
  const products = await Product.find({ isFeatured: true, isActive: true })
    .populate('createdBy', 'username')
    .limit(6);

  res.json({
    success: true,
    count: products.length,
    data: products
  });
});

// @desc    Get product categories
// @route   GET /api/products/categories
// @access  Public
const getCategories = asyncHandler(async (req, res) => {
  const categories = await Product.distinct('category');

  res.json({
    success: true,
    data: categories
  });
});

module.exports = {
  getProducts,
  getProductById,
  getProductByProductId,
  createProduct,
  updateProduct,
  deleteProduct,
  addProductReview,
  getFeaturedProducts,
  getCategories
};
