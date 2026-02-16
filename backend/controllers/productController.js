const Product = require('../models/Product');
const { asyncHandler } = require('../middleware/errorHandler');
const path = require('path');
const fs = require('fs');

const parseJSONField = (field, fallback = null) => {
  if (field === undefined || field === null || field === '') {
    return fallback;
  }

  if (typeof field !== 'string') {
    return field;
  }

  try {
    return JSON.parse(field);
  } catch {
    return fallback !== null ? fallback : field;
  }
};

const parseArrayField = (field) => {
  const parsed = parseJSONField(field, field);

  if (Array.isArray(parsed)) {
    return parsed
      .map((item) => (typeof item === 'string' ? item.trim() : String(item)))
      .filter(Boolean);
  }

  if (typeof parsed === 'string' && parsed.trim()) {
    return [parsed.trim()];
  }

  return [];
};

const toBoolean = (value, fallback = false) => {
  if (value === undefined || value === null) {
    return fallback;
  }

  if (typeof value === 'boolean') {
    return value;
  }

  if (typeof value === 'string') {
    return ['true', '1', 'on', 'yes'].includes(value.toLowerCase());
  }

  return Boolean(value);
};

const getUploadedImagePaths = (req) => {
  const uploadedFiles = [];

  if (req.file) {
    uploadedFiles.push(req.file);
  }

  if (Array.isArray(req.files)) {
    uploadedFiles.push(...req.files);
  } else if (req.files && typeof req.files === 'object') {
    if (Array.isArray(req.files.mainImage)) {
      uploadedFiles.push(...req.files.mainImage);
    }
    if (Array.isArray(req.files.additionalImages)) {
      uploadedFiles.push(...req.files.additionalImages);
    }
    if (Array.isArray(req.files.images)) {
      uploadedFiles.push(...req.files.images);
    }
  }

  return uploadedFiles
    .filter((file) => file && file.filename)
    .map((file) => `/uploads/products/${file.filename}`);
};

const resolveUploadFilePath = (imagePath) => {
  if (typeof imagePath !== 'string') {
    return null;
  }

  const normalizedPath = imagePath.trim().replace(/^\/+/, '');

  if (!normalizedPath.startsWith('uploads/')) {
    return null;
  }

  return path.join(__dirname, '..', normalizedPath);
};

const deleteUploadedFiles = (imagePaths = []) => {
  imagePaths.forEach((imagePath) => {
    const fullPath = resolveUploadFilePath(imagePath);

    if (fullPath && fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
    }
  });
};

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
  const isAdmin = req.user?.role === 'admin';
  
  if (category) filter.category = category;

  if (isActive === 'true') {
    filter.isActive = true;
  } else if (isActive === 'false') {
    filter.isActive = isAdmin ? false : true;
  } else if (isActive === 'all' && isAdmin) {
    // Admin can request active + inactive products together.
  } else {
    filter.isActive = true;
  }
  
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
    isFeatured,
    mainImage: bodyMainImage
  } = req.body;
  const normalizedProductId = String(productId || '').trim().toUpperCase();

  if (!normalizedProductId) {
    return res.status(400).json({
      success: false,
      message: 'Product ID is required'
    });
  }

  // Check if product ID already exists
  const productExists = await Product.findOne({ productId: normalizedProductId });
  
  if (productExists) {
    return res.status(400).json({
      success: false,
      message: 'Product with this ID already exists'
    });
  }

  // Handle image uploads
  const uploadedImages = getUploadedImagePaths(req);
  const bodyImageList = parseArrayField(req.body.images);
  const normalizedMainImage = typeof bodyMainImage === 'string' ? bodyMainImage.trim() : '';

  let images = uploadedImages.length > 0 ? uploadedImages : bodyImageList;
  let mainImage = uploadedImages.length > 0 ? uploadedImages[0] : normalizedMainImage;

  if (!mainImage && images.length > 0) {
    mainImage = images[0];
  }

  if (mainImage && !images.includes(mainImage)) {
    images = [mainImage, ...images];
  }

  if (!mainImage) {
    return res.status(400).json({
      success: false,
      message: 'Main product image is required'
    });
  }

  const parsedFeatures = parseArrayField(features);
  const parsedTags = parseArrayField(tags);
  const parsedSpecifications = parseJSONField(specifications, {});
  const formattedSpecifications = (
    parsedSpecifications &&
    typeof parsedSpecifications === 'object' &&
    !Array.isArray(parsedSpecifications)
  ) ? parsedSpecifications : {};

  const product = await Product.create({
    productId: normalizedProductId,
    name,
    description,
    shortDescription: shortDescription || '',
    price: Number(price),
    originalPrice: originalPrice ? Number(originalPrice) : null,
    mainImage,
    images: images.length > 0 ? images : [mainImage],
    category,
    subcategory: subcategory || '',
    specifications: formattedSpecifications,
    features: parsedFeatures || [],
    stock: Number(stock) || 0,
    tags: parsedTags || [],
    isFeatured: toBoolean(isFeatured, false),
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

  const uploadedImages = getUploadedImagePaths(req);

  // Replace images only when a new image upload is provided
  if (uploadedImages.length > 0) {
    deleteUploadedFiles(product.images || []);
    product.images = uploadedImages;
    product.mainImage = uploadedImages[0];
  } else {
    const nextMainImage = typeof req.body.mainImage === 'string' ? req.body.mainImage.trim() : '';
    const nextImages = req.body.images !== undefined ? parseArrayField(req.body.images) : null;

    if (nextImages && nextImages.length > 0) {
      product.images = nextImages;
    }

    if (nextMainImage) {
      product.mainImage = nextMainImage;
    }

    if (product.mainImage && (!product.images || product.images.length === 0)) {
      product.images = [product.mainImage];
    } else if (product.mainImage && product.images && !product.images.includes(product.mainImage)) {
      product.images = [product.mainImage, ...product.images];
    }
  }

  // Update fields
  product.name = req.body.name || product.name;
  product.description = req.body.description || product.description;
  product.shortDescription = req.body.shortDescription !== undefined ? req.body.shortDescription : product.shortDescription;
  product.price = req.body.price !== undefined ? Number(req.body.price) : product.price;
  product.originalPrice = req.body.originalPrice !== undefined ? (req.body.originalPrice ? Number(req.body.originalPrice) : null) : product.originalPrice;
  product.category = req.body.category || product.category;
  product.subcategory = req.body.subcategory !== undefined ? req.body.subcategory : product.subcategory;
  if (req.body.specifications !== undefined) {
    const parsedSpecifications = parseJSONField(req.body.specifications, {});
    if (parsedSpecifications && typeof parsedSpecifications === 'object' && !Array.isArray(parsedSpecifications)) {
      product.specifications = parsedSpecifications;
    }
  }
  if (req.body.features !== undefined) {
    product.features = parseArrayField(req.body.features);
  }
  product.stock = req.body.stock !== undefined ? Number(req.body.stock) : product.stock;
  if (req.body.tags !== undefined) {
    product.tags = parseArrayField(req.body.tags);
  }
  product.isActive = toBoolean(req.body.isActive, product.isActive);
  product.isFeatured = toBoolean(req.body.isFeatured, product.isFeatured);
  product.updatedBy = req.userId;

  if (product.mainImage && (!product.images || product.images.length === 0)) {
    product.images = [product.mainImage];
  }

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
  deleteUploadedFiles(product.images || []);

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
