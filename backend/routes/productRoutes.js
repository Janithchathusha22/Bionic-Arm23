const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const {
  getProducts,
  getProductById,
  getProductByProductId,
  createProduct,
  updateProduct,
  deleteProduct,
  addProductReview,
  getFeaturedProducts,
  getCategories
} = require('../controllers/productController');
const { authenticate, authorizeAdmin, optionalAuth } = require('../middleware/auth');
const { handleUpload, uploadMixed } = require('../middleware/upload');

const applyProductUpload = (req, res, next) => {
  if (req.headers['content-type']?.includes('multipart/form-data')) {
    return handleUpload(uploadMixed)(req, res, next);
  }
  next();
};

// Validation middleware
const productValidation = [
  body('productId')
    .trim()
    .notEmpty()
    .withMessage('Product ID is required'),
  body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Product name must be between 2 and 100 characters'),
  body('description')
    .trim()
    .isLength({ min: 10, max: 2000 })
    .withMessage('Description must be between 10 and 2000 characters'),
  body('price')
    .isFloat({ min: 0 })
    .withMessage('Price must be a positive number'),
  body('category')
    .notEmpty()
    .withMessage('Category is required'),
  body('stock')
    .isInt({ min: 0 })
    .withMessage('Stock must be a non-negative integer')
];

const reviewValidation = [
  body('rating')
    .isInt({ min: 1, max: 5 })
    .withMessage('Rating must be between 1 and 5'),
  body('comment')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Comment cannot exceed 500 characters')
];

// Public routes
router.get('/', optionalAuth, getProducts);
router.get('/featured', getFeaturedProducts);
router.get('/categories', getCategories);
router.get('/product-id/:productId', getProductByProductId);
router.get('/:id', getProductById);

// Protected routes (require authentication)
router.post('/:id/reviews', authenticate, reviewValidation, addProductReview);

// Admin only routes
router.post('/', 
  authenticate, 
  authorizeAdmin, 
  applyProductUpload,
  productValidation, 
  createProduct
);

router.put('/:id', 
  authenticate, 
  authorizeAdmin, 
  applyProductUpload,
  updateProduct
);

router.delete('/:id', authenticate, authorizeAdmin, deleteProduct);

module.exports = router;
