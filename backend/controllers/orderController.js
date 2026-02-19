const Cart = require('../models/Cart');
const Product = require('../models/Product');
const Order = require('../models/Order');
const OrderCatalog = require('../models/OrderCatalog');
const { asyncHandler } = require('../middleware/errorHandler');

const DEFAULT_ORDER_CATALOG = {
  handSizes: ['Small', 'Medium', 'Large', 'Extra Large'],
  regions: ['North America', 'South America', 'Europe', 'Middle East', 'Africa', 'Asia Pacific', 'South Asia'],
  countries: ['United States', 'Canada', 'United Kingdom', 'Germany', 'France', 'United Arab Emirates', 'India', 'Sri Lanka', 'Australia'],
  colors: ['Black', 'White', 'Silver', 'Blue', 'Red'],
  paymentMethods: ['Credit Card', 'Bank Transfer', 'PayPal', 'Cash on Delivery']
};

const CATALOG_KEY = 'default-order-config';
const CATALOG_FIELDS = ['handSizes', 'regions', 'countries', 'colors', 'paymentMethods'];

const normalizeText = (value) => String(value || '').trim();

const normalizeOptionList = (values = []) => {
  if (!Array.isArray(values)) return [];

  const normalized = [];
  const seen = new Set();

  for (const value of values) {
    const text = normalizeText(value);
    const key = text.toLowerCase();
    if (!text || seen.has(key)) continue;
    normalized.push(text);
    seen.add(key);
  }

  return normalized;
};

const toOrderStatus = (value) => {
  const normalized = normalizeText(value).toLowerCase();
  if (['pending', 'approved', 'rejected'].includes(normalized)) {
    return normalized;
  }
  return 'pending';
};

const toPaymentStatus = (value, approvalStatus = 'pending') => {
  const normalized = normalizeText(value).toLowerCase();

  if (normalized === 'completed') {
    return 'completed';
  }

  if (approvalStatus === 'approved') {
    return 'pending';
  }

  return 'not_allowed';
};

const normalizeOrderResponse = (orderInput) => {
  const rawOrder = typeof orderInput?.toObject === 'function'
    ? orderInput.toObject()
    : { ...(orderInput || {}) };

  const normalizedApprovalStatus = toOrderStatus(rawOrder.approvalStatus);
  const normalizedPaymentStatus = toPaymentStatus(rawOrder.paymentStatus, normalizedApprovalStatus);

  return {
    ...rawOrder,
    approvalStatus: normalizedApprovalStatus,
    paymentStatus: normalizedPaymentStatus
  };
};

const pendingApprovalFilter = {
  $or: [
    { approvalStatus: 'pending' },
    { approvalStatus: { $exists: false } },
    { approvalStatus: null },
    { approvalStatus: '' }
  ]
};

const toCatalogResponse = (catalog) => ({
  handSizes: catalog.handSizes || [],
  regions: catalog.regions || [],
  countries: catalog.countries || [],
  colors: catalog.colors || [],
  paymentMethods: catalog.paymentMethods || []
});

const resolveCatalogValue = (input, options = []) => {
  const normalizedInput = normalizeText(input);
  if (!normalizedInput) return null;

  const match = options.find((option) =>
    normalizeText(option).toLowerCase() === normalizedInput.toLowerCase()
  );

  return match || null;
};

const mergeCatalogOptions = (existingOptions = [], defaultOptions = []) => {
  const current = normalizeOptionList(existingOptions);
  if (current.length > 0) return current;
  return normalizeOptionList(defaultOptions);
};

const ensureOrderCatalog = async () => {
  const existingCatalog = await OrderCatalog.findOne({ key: CATALOG_KEY, isActive: true });

  if (existingCatalog) {
    let hasChanges = false;

    for (const field of CATALOG_FIELDS) {
      const merged = mergeCatalogOptions(existingCatalog[field] || [], DEFAULT_ORDER_CATALOG[field] || []);
      const current = (existingCatalog[field] || []).map((value) => normalizeText(value)).filter(Boolean);

      if (JSON.stringify(merged) !== JSON.stringify(current)) {
        existingCatalog[field] = merged;
        hasChanges = true;
      }
    }

    if (hasChanges) {
      await existingCatalog.save();
    }

    return existingCatalog;
  }

  return await OrderCatalog.create({
    key: CATALOG_KEY,
    handSizes: normalizeOptionList(DEFAULT_ORDER_CATALOG.handSizes),
    regions: normalizeOptionList(DEFAULT_ORDER_CATALOG.regions),
    countries: normalizeOptionList(DEFAULT_ORDER_CATALOG.countries),
    colors: normalizeOptionList(DEFAULT_ORDER_CATALOG.colors),
    paymentMethods: normalizeOptionList(DEFAULT_ORDER_CATALOG.paymentMethods)
  });
};

const createPaymentReference = () => {
  const randomSuffix = Math.floor(Math.random() * 9000 + 1000);
  return `PAY-${Date.now()}-${randomSuffix}`;
};

// @desc    Get order catalog options used by order form
// @route   GET /api/orders/catalog
// @access  Private
const getOrderCatalog = asyncHandler(async (req, res) => {
  const catalog = await ensureOrderCatalog();

  res.json({
    success: true,
    data: toCatalogResponse(catalog)
  });
});

// @desc    Get order catalog options for admin management
// @route   GET /api/orders/admin/catalog
// @access  Private/Admin
const getOrderCatalogForAdmin = asyncHandler(async (req, res) => {
  const catalog = await ensureOrderCatalog();

  res.json({
    success: true,
    data: {
      _id: catalog._id,
      key: catalog.key,
      isActive: catalog.isActive,
      ...toCatalogResponse(catalog)
    }
  });
});

// @desc    Replace one or more catalog option arrays
// @route   PUT /api/orders/admin/catalog
// @access  Private/Admin
const updateOrderCatalog = asyncHandler(async (req, res) => {
  const catalog = await ensureOrderCatalog();
  let hasAnyField = false;

  for (const field of CATALOG_FIELDS) {
    if (!Object.prototype.hasOwnProperty.call(req.body || {}, field)) continue;
    hasAnyField = true;

    const normalized = normalizeOptionList(req.body[field]);
    if (normalized.length === 0) {
      return res.status(400).json({
        success: false,
        message: `${field} must include at least one option.`
      });
    }

    catalog[field] = normalized;
  }

  if (!hasAnyField) {
    return res.status(400).json({
      success: false,
      message: `No catalog fields provided. Supported fields: ${CATALOG_FIELDS.join(', ')}.`
    });
  }

  await catalog.save();

  res.json({
    success: true,
    message: 'Order catalog updated successfully.',
    data: toCatalogResponse(catalog)
  });
});

// @desc    Add one option to a specific catalog field
// @route   POST /api/orders/admin/catalog/:field
// @access  Private/Admin
const addOrderCatalogOption = asyncHandler(async (req, res) => {
  const { field } = req.params;
  const value = normalizeText(req.body?.value);

  if (!CATALOG_FIELDS.includes(field)) {
    return res.status(400).json({
      success: false,
      message: `Invalid catalog field. Supported fields: ${CATALOG_FIELDS.join(', ')}.`
    });
  }

  if (!value) {
    return res.status(400).json({
      success: false,
      message: 'Option value is required.'
    });
  }

  const catalog = await ensureOrderCatalog();
  const existing = normalizeOptionList(catalog[field] || []);
  const exists = existing.some((option) => option.toLowerCase() === value.toLowerCase());

  if (!exists) {
    existing.push(value);
    catalog[field] = existing;
    await catalog.save();
  }

  res.status(exists ? 200 : 201).json({
    success: true,
    message: exists ? 'Option already exists.' : 'Option added successfully.',
    data: toCatalogResponse(catalog)
  });
});

// @desc    Remove one option from a specific catalog field
// @route   DELETE /api/orders/admin/catalog/:field/:value
// @access  Private/Admin
const removeOrderCatalogOption = asyncHandler(async (req, res) => {
  const { field } = req.params;
  const value = normalizeText(req.params.value);

  if (!CATALOG_FIELDS.includes(field)) {
    return res.status(400).json({
      success: false,
      message: `Invalid catalog field. Supported fields: ${CATALOG_FIELDS.join(', ')}.`
    });
  }

  if (!value) {
    return res.status(400).json({
      success: false,
      message: 'Option value is required.'
    });
  }

  const catalog = await ensureOrderCatalog();
  const options = normalizeOptionList(catalog[field] || []);
  const filtered = options.filter((option) => option.toLowerCase() !== value.toLowerCase());

  if (filtered.length === options.length) {
    return res.status(404).json({
      success: false,
      message: 'Option not found.'
    });
  }

  if (filtered.length === 0) {
    return res.status(400).json({
      success: false,
      message: `${field} must include at least one option.`
    });
  }

  catalog[field] = filtered;
  await catalog.save();

  res.json({
    success: true,
    message: 'Option removed successfully.',
    data: toCatalogResponse(catalog)
  });
});

// @desc    Create a new order request (starts with admin approval pending)
// @route   POST /api/orders
// @access  Private
const createOrderRequest = asyncHandler(async (req, res) => {
  const {
    handSize,
    region,
    country,
    color,
    customerNote = ''
  } = req.body || {};
  const catalog = await ensureOrderCatalog();

  const resolvedHandSize = resolveCatalogValue(handSize, catalog.handSizes);
  const resolvedRegion = resolveCatalogValue(region, catalog.regions);
  const resolvedCountry = resolveCatalogValue(country, catalog.countries);
  const resolvedColor = resolveCatalogValue(color, catalog.colors);

  if (!resolvedHandSize || !resolvedRegion || !resolvedCountry || !resolvedColor) {
    return res.status(400).json({
      success: false,
      message: 'Invalid order selections. Please select values from the provided options.'
    });
  }

  const cart = await Cart.findOne({ user: req.userId })
    .populate('items.product', 'productId name mainImage price stock isActive');

  if (!cart || cart.items.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Cart is empty. Add products before creating an order.'
    });
  }

  const validCartItems = cart.items.filter((item) => item.product && item.product.isActive);

  if (validCartItems.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'No valid products found in cart.'
    });
  }

  // Keep cart clean when products were removed/deactivated.
  if (validCartItems.length !== cart.items.length) {
    cart.items = validCartItems;
    await cart.save();
  }

  const outOfStockItem = validCartItems.find((item) => item.product.stock < item.quantity);

  if (outOfStockItem) {
    return res.status(400).json({
      success: false,
      message: `${outOfStockItem.product.name} has limited stock. Please update your cart.`
    });
  }

  const items = validCartItems.map((item) => {
    const unitPrice = typeof item.price === 'number' ? item.price : item.product.price;
    const lineTotal = unitPrice * item.quantity;

    return {
      product: item.product._id,
      productId: item.product.productId,
      name: item.product.name,
      image: item.product.mainImage || '',
      quantity: Number(item.quantity),
      unitPrice: Number(unitPrice),
      lineTotal: Number(lineTotal)
    };
  });

  const subtotal = items.reduce((total, item) => total + item.lineTotal, 0);
  const totalItems = items.reduce((total, item) => total + item.quantity, 0);

  const order = await Order.create({
    user: req.userId,
    items,
    totalItems,
    subtotal,
    handSize: resolvedHandSize,
    region: resolvedRegion,
    country: resolvedCountry,
    color: resolvedColor,
    customerNote: normalizeText(customerNote),
    approvalStatus: 'pending',
    paymentStatus: 'not_allowed'
  });

  if (process.env.NODE_ENV === 'development') {
    console.log(
      `[Order] Created order ${order._id} for user ${req.userId} (country: ${resolvedCountry}, items: ${items.length}).`
    );
  }

  // Clear cart after order request is created.
  cart.items = [];
  cart.couponCode = null;
  cart.discountAmount = 0;
  cart.lastUpdated = Date.now();
  await cart.save();

  res.status(201).json({
    success: true,
    message: 'Order request submitted. Waiting for admin approval.',
    data: normalizeOrderResponse(order)
  });
});

// @desc    Get current user's orders
// @route   GET /api/orders/my
// @access  Private
const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.userId })
    .populate('approvedBy', 'username')
    .sort({ createdAt: -1 });

  const normalizedOrders = orders.map(normalizeOrderResponse);

  res.json({
    success: true,
    count: normalizedOrders.length,
    data: normalizedOrders
  });
});

// @desc    Get single current user's order
// @route   GET /api/orders/my/:id
// @access  Private
const getMyOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, user: req.userId })
    .populate('approvedBy', 'username');

  if (!order) {
    return res.status(404).json({
      success: false,
      message: 'Order not found'
    });
  }

  res.json({
    success: true,
    data: normalizeOrderResponse(order)
  });
});

// @desc    Submit payment for an approved order
// @route   PATCH /api/orders/:id/pay
// @access  Private
const submitOrderPayment = asyncHandler(async (req, res) => {
  const { paymentMethod } = req.body || {};
  const catalog = await ensureOrderCatalog();
  const resolvedPaymentMethod = resolveCatalogValue(paymentMethod, catalog.paymentMethods);

  if (!resolvedPaymentMethod) {
    return res.status(400).json({
      success: false,
      message: 'Invalid payment method.'
    });
  }

  const order = await Order.findOne({ _id: req.params.id, user: req.userId });

  if (!order) {
    return res.status(404).json({
      success: false,
      message: 'Order not found'
    });
  }

  if (toOrderStatus(order.approvalStatus) !== 'approved') {
    return res.status(403).json({
      success: false,
      message: 'Admin approval is required before payment.'
    });
  }

  if (order.paymentStatus === 'completed') {
    return res.status(400).json({
      success: false,
      message: 'Payment has already been completed for this order.'
    });
  }

  const orderedProductIds = order.items.map((item) => item.product);
  const products = await Product.find({ _id: { $in: orderedProductIds } });
  const productsById = new Map(products.map((product) => [product._id.toString(), product]));

  for (const item of order.items) {
    const product = productsById.get(item.product.toString());

    if (!product || !product.isActive) {
      return res.status(400).json({
        success: false,
        message: `Product ${item.name} is no longer available.`
      });
    }

    if (product.stock < item.quantity) {
      return res.status(400).json({
        success: false,
        message: `Insufficient stock for ${product.name}.`
      });
    }
  }

  for (const item of order.items) {
    const product = productsById.get(item.product.toString());
    product.stock -= item.quantity;
    await product.save();
  }

  order.paymentMethod = resolvedPaymentMethod;
  order.paymentStatus = 'completed';
  order.paymentReference = createPaymentReference();
  order.paidAt = new Date();
  await order.save();

  res.json({
    success: true,
    message: 'Payment completed successfully.',
    data: normalizeOrderResponse(order)
  });
});

// @desc    Get all orders for admin
// @route   GET /api/orders/admin/list
// @access  Private/Admin
const getAllOrdersForAdmin = asyncHandler(async (req, res) => {
  const { approvalStatus = 'all' } = req.query;
  const filter = {};

  if (approvalStatus === 'pending') {
    // Treat legacy records without approvalStatus as pending.
    filter.$or = pendingApprovalFilter.$or;
  } else if (['approved', 'rejected'].includes(approvalStatus)) {
    filter.approvalStatus = approvalStatus;
  }

  const [orders, pendingCount, approvedCount, rejectedCount, paidCount] = await Promise.all([
    Order.find(filter)
      .populate('user', 'username email firstName lastName')
      .populate('approvedBy', 'username')
      .sort({ createdAt: -1 }),
    Order.countDocuments(pendingApprovalFilter),
    Order.countDocuments({ approvalStatus: 'approved' }),
    Order.countDocuments({ approvalStatus: 'rejected' }),
    Order.countDocuments({ paymentStatus: 'completed' })
  ]);

  const normalizedOrders = orders.map(normalizeOrderResponse);

  res.json({
    success: true,
    count: normalizedOrders.length,
    summary: {
      pendingCount,
      approvedCount,
      rejectedCount,
      paidCount
    },
    data: normalizedOrders
  });
});

// @desc    Get admin notifications about pending order approvals
// @route   GET /api/orders/admin/notifications
// @access  Private/Admin
const getAdminOrderNotifications = asyncHandler(async (req, res) => {
  const pendingCount = await Order.countDocuments(pendingApprovalFilter);
  const latestPendingOrders = await Order.find(pendingApprovalFilter)
    .populate('user', 'username email')
    .sort({ createdAt: -1 })
    .limit(10);
  const normalizedLatestPendingOrders = latestPendingOrders.map(normalizeOrderResponse);

  res.json({
    success: true,
    data: {
      pendingCount,
      latestPendingOrders: normalizedLatestPendingOrders
    }
  });
});

// @desc    Approve order request
// @route   PATCH /api/orders/admin/:id/approve
// @access  Private/Admin
const approveOrderRequest = asyncHandler(async (req, res) => {
  const { adminNote = '' } = req.body || {};
  const order = await Order.findById(req.params.id);

  if (!order) {
    return res.status(404).json({
      success: false,
      message: 'Order not found'
    });
  }

  const currentApprovalStatus = toOrderStatus(order.approvalStatus);

  if (currentApprovalStatus !== 'pending') {
    return res.status(400).json({
      success: false,
      message: `Only pending orders can be approved. Current status: ${currentApprovalStatus}.`
    });
  }

  order.approvalStatus = 'approved';
  order.adminNote = normalizeText(adminNote);
  order.approvedBy = req.userId;
  order.approvedAt = new Date();
  order.rejectedAt = null;
  if (toPaymentStatus(order.paymentStatus, 'approved') !== 'completed') {
    order.paymentStatus = 'pending';
  }

  const updatedOrder = await order.save();

  res.json({
    success: true,
    message: 'Order approved successfully.',
    data: normalizeOrderResponse(updatedOrder)
  });
});

// @desc    Reject order request
// @route   PATCH /api/orders/admin/:id/reject
// @access  Private/Admin
const rejectOrderRequest = asyncHandler(async (req, res) => {
  const { adminNote = '' } = req.body || {};
  const order = await Order.findById(req.params.id);

  if (!order) {
    return res.status(404).json({
      success: false,
      message: 'Order not found'
    });
  }

  const currentApprovalStatus = toOrderStatus(order.approvalStatus);

  if (currentApprovalStatus !== 'pending') {
    return res.status(400).json({
      success: false,
      message: `Only pending orders can be rejected. Current status: ${currentApprovalStatus}.`
    });
  }

  order.approvalStatus = 'rejected';
  order.adminNote = normalizeText(adminNote);
  order.approvedBy = null;
  order.approvedAt = null;
  order.rejectedAt = new Date();
  order.paymentStatus = 'not_allowed';
  order.paymentMethod = '';
  order.paymentReference = '';
  order.paidAt = null;

  const updatedOrder = await order.save();

  res.json({
    success: true,
    message: 'Order rejected successfully.',
    data: normalizeOrderResponse(updatedOrder)
  });
});

module.exports = {
  getOrderCatalog,
  getOrderCatalogForAdmin,
  updateOrderCatalog,
  addOrderCatalogOption,
  removeOrderCatalogOption,
  createOrderRequest,
  getMyOrders,
  getMyOrderById,
  submitOrderPayment,
  getAllOrdersForAdmin,
  getAdminOrderNotifications,
  approveOrderRequest,
  rejectOrderRequest
};
