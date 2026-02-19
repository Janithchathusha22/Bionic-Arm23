const Cart = require('../models/Cart');
const Product = require('../models/Product');
const { asyncHandler } = require('../middleware/errorHandler');

// @desc    Get user's cart
// @route   GET /api/cart
// @access  Private
const getCart = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.userId })
    .populate('items.product', 'name price mainImage stock isActive');

  if (!cart) {
    // Return empty cart if none exists
    return res.json({
      success: true,
      data: {
        items: [],
        subtotal: 0,
        total: 0,
        totalItems: 0
      }
    });
  }

  // Filter out items with deleted or inactive products
  const validItems = cart.items.filter(item => 
    item.product && item.product.isActive
  );

  // Update cart if items were removed
  if (validItems.length !== cart.items.length) {
    cart.items = validItems;
    await cart.save();
  }

  res.json({
    success: true,
    data: {
      ...cart.toObject(),
      subtotal: cart.subtotal,
      total: cart.total,
      totalItems: cart.totalItems
    }
  });
});

// @desc    Add item to cart
// @route   POST /api/cart/add
// @access  Private
const addToCart = asyncHandler(async (req, res) => {
  const { productId, quantity = 1 } = req.body;

  // Validate input
  if (!productId) {
    return res.status(400).json({
      success: false,
      message: 'Product ID is required'
    });
  }

  // Find product
  const product = await Product.findById(productId);

  if (!product) {
    return res.status(404).json({
      success: false,
      message: 'Product not found'
    });
  }

  // Check if product is active
  if (!product.isActive) {
    return res.status(400).json({
      success: false,
      message: 'This product is no longer available'
    });
  }

  // Check stock availability
  if (product.stock < quantity) {
    return res.status(400).json({
      success: false,
      message: `Only ${product.stock} items available in stock`
    });
  }

  // Find or create cart
  let cart = await Cart.findOne({ user: req.userId });

  if (!cart) {
    cart = new Cart({
      user: req.userId,
      items: []
    });
  }

  // Check if product already in cart
  const existingItem = cart.items.find(item => 
    item.product.toString() === productId
  );

  if (existingItem) {
    // Check if total quantity exceeds stock
    const newQuantity = existingItem.quantity + Number(quantity);
    if (newQuantity > product.stock) {
      return res.status(400).json({
        success: false,
        message: `Cannot add more items. Only ${product.stock} available in stock. You already have ${existingItem.quantity} in cart.`
      });
    }
    existingItem.quantity = newQuantity;
  } else {
    cart.items.push({
      product: productId,
      quantity: Number(quantity),
      price: product.price
    });
  }

  cart.lastUpdated = Date.now();
  await cart.save();

  // Populate and return updated cart
  const updatedCart = await Cart.findById(cart._id)
    .populate('items.product', 'name price mainImage stock isActive');

  if (process.env.NODE_ENV === 'development') {
    console.log(
      `[Cart] Added product ${productId} (qty: ${Number(quantity)}) for user ${req.userId}. Cart items: ${updatedCart.items.length}.`
    );
  }

  res.json({
    success: true,
    message: 'Item added to cart successfully',
    data: {
      ...updatedCart.toObject(),
      subtotal: updatedCart.subtotal,
      total: updatedCart.total,
      totalItems: updatedCart.totalItems
    }
  });
});

// @desc    Remove item from cart
// @route   DELETE /api/cart/remove/:productId
// @access  Private
const removeFromCart = asyncHandler(async (req, res) => {
  const { productId } = req.params;

  const cart = await Cart.findOne({ user: req.userId });

  if (!cart) {
    return res.status(404).json({
      success: false,
      message: 'Cart not found'
    });
  }

  // Remove item
  cart.items = cart.items.filter(item => 
    item.product.toString() !== productId
  );

  cart.lastUpdated = Date.now();
  await cart.save();

  // Populate and return updated cart
  const updatedCart = await Cart.findById(cart._id)
    .populate('items.product', 'name price mainImage stock isActive');

  res.json({
    success: true,
    message: 'Item removed from cart successfully',
    data: {
      ...updatedCart.toObject(),
      subtotal: updatedCart.subtotal,
      total: updatedCart.total,
      totalItems: updatedCart.totalItems
    }
  });
});

// @desc    Update cart item quantity
// @route   PUT /api/cart/update/:productId
// @access  Private
const updateCartItem = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const { quantity } = req.body;

  if (quantity === undefined || quantity < 0) {
    return res.status(400).json({
      success: false,
      message: 'Valid quantity is required'
    });
  }

  const cart = await Cart.findOne({ user: req.userId });

  if (!cart) {
    return res.status(404).json({
      success: false,
      message: 'Cart not found'
    });
  }

  // Find item
  const item = cart.items.find(item => 
    item.product.toString() === productId
  );

  if (!item) {
    return res.status(404).json({
      success: false,
      message: 'Item not found in cart'
    });
  }

  // If quantity is 0, remove item
  if (quantity === 0) {
    return removeFromCart(req, res);
  }

  // Check stock availability
  const product = await Product.findById(productId);
  if (!product || product.stock < quantity) {
    return res.status(400).json({
      success: false,
      message: `Only ${product?.stock || 0} items available in stock`
    });
  }

  // Update quantity
  item.quantity = Number(quantity);
  cart.lastUpdated = Date.now();
  await cart.save();

  // Populate and return updated cart
  const updatedCart = await Cart.findById(cart._id)
    .populate('items.product', 'name price mainImage stock isActive');

  res.json({
    success: true,
    message: 'Cart updated successfully',
    data: {
      ...updatedCart.toObject(),
      subtotal: updatedCart.subtotal,
      total: updatedCart.total,
      totalItems: updatedCart.totalItems
    }
  });
});

// @desc    Clear entire cart
// @route   DELETE /api/cart/clear
// @access  Private
const clearCart = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.userId });

  if (!cart) {
    return res.json({
      success: true,
      message: 'Cart is already empty',
      data: {
        items: [],
        subtotal: 0,
        total: 0,
        totalItems: 0
      }
    });
  }

  cart.items = [];
  cart.couponCode = null;
  cart.discountAmount = 0;
  cart.lastUpdated = Date.now();
  await cart.save();

  res.json({
    success: true,
    message: 'Cart cleared successfully',
    data: {
      items: [],
      subtotal: 0,
      total: 0,
      totalItems: 0
    }
  });
});

// @desc    Get cart item count
// @route   GET /api/cart/count
// @access  Private
const getCartCount = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.userId });

  const count = cart ? cart.getItemCount() : 0;

  res.json({
    success: true,
    data: { count }
  });
});

// @desc    Apply coupon to cart
// @route   POST /api/cart/coupon
// @access  Private
const applyCoupon = asyncHandler(async (req, res) => {
  const { couponCode } = req.body;

  // This is a simplified coupon system
  // In production, you'd have a Coupon model with validation
  const validCoupons = {
    'BIONIC10': 10,
    'BIONIC20': 20,
    'WELCOME15': 15
  };

  const cart = await Cart.findOne({ user: req.userId });

  if (!cart || cart.items.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Cart is empty'
    });
  }

  if (!validCoupons[couponCode.toUpperCase()]) {
    return res.status(400).json({
      success: false,
      message: 'Invalid coupon code'
    });
  }

  const discountPercentage = validCoupons[couponCode.toUpperCase()];
  const subtotal = cart.subtotal;
  const discountAmount = (subtotal * discountPercentage) / 100;

  cart.couponCode = couponCode.toUpperCase();
  cart.discountAmount = discountAmount;
  await cart.save();

  res.json({
    success: true,
    message: `Coupon applied successfully. ${discountPercentage}% discount`,
    data: {
      couponCode: cart.couponCode,
      discountAmount,
      subtotal,
      total: cart.total
    }
  });
});

// @desc    Remove coupon from cart
// @route   DELETE /api/cart/coupon
// @access  Private
const removeCoupon = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.userId });

  if (!cart) {
    return res.status(404).json({
      success: false,
      message: 'Cart not found'
    });
  }

  cart.couponCode = null;
  cart.discountAmount = 0;
  await cart.save();

  res.json({
    success: true,
    message: 'Coupon removed successfully',
    data: {
      couponCode: null,
      discountAmount: 0,
      subtotal: cart.subtotal,
      total: cart.total
    }
  });
});

module.exports = {
  getCart,
  addToCart,
  removeFromCart,
  updateCartItem,
  clearCart,
  getCartCount,
  applyCoupon,
  removeCoupon
};
