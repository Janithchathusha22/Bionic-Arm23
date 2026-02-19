const express = require('express');
const router = express.Router();
const {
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
} = require('../controllers/orderController');
const { authenticate, authorizeAdmin } = require('../middleware/auth');

router.use(authenticate);

// User routes
router.get('/catalog', getOrderCatalog);
router.post('/', createOrderRequest);
router.get('/my', getMyOrders);
router.get('/my/:id', getMyOrderById);
router.patch('/:id/pay', submitOrderPayment);

// Admin routes
router.get('/admin/catalog', authorizeAdmin, getOrderCatalogForAdmin);
router.put('/admin/catalog', authorizeAdmin, updateOrderCatalog);
router.post('/admin/catalog/:field', authorizeAdmin, addOrderCatalogOption);
router.delete('/admin/catalog/:field/:value', authorizeAdmin, removeOrderCatalogOption);
router.get('/admin/list', authorizeAdmin, getAllOrdersForAdmin);
router.get('/admin/notifications', authorizeAdmin, getAdminOrderNotifications);
router.patch('/admin/:id/approve', authorizeAdmin, approveOrderRequest);
router.patch('/admin/:id/reject', authorizeAdmin, rejectOrderRequest);

module.exports = router;
