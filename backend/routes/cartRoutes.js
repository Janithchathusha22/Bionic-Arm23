const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const {
  getCart,
  addToCart,
  removeFromCart,
  updateCartItem,
  clearCart,
  getCartCount,
  applyCoupon,
  removeCoupon
} = require('../controllers/cartController');
const { authenticate } = require('../middleware/auth');

// Validation middleware
const addToCartValidation = [
  body('productId')
    .notEmpty()
    .withMessage('Product ID is required'),
  body('quantity')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Quantity must be at least 1')
];

const updateCartValidation = [
  body('quantity')
    .isInt({ min: 0 })
    .withMessage('Quantity must be a non-negative integer')
];

const couponValidation = [
  body('couponCode')
    .trim()
    .notEmpty()
    .withMessage('Coupon code is required')
];

// All cart routes require authentication
router.use(authenticate);

// Cart routes
router.get('/', getCart);
router.get('/count', getCartCount);
router.post('/add', addToCartValidation, addToCart);
router.put('/update/:productId', updateCartValidation, updateCartItem);
router.delete('/remove/:productId', removeFromCart);
router.delete('/clear', clearCart);

// Coupon routes
router.post('/coupon', couponValidation, applyCoupon);
router.delete('/coupon', removeCoupon);

module.exports = router;
