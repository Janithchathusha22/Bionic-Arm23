const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true
  },
  productId: {
    type: String,
    required: true,
    trim: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  image: {
    type: String,
    default: ''
  },
  quantity: {
    type: Number,
    required: true,
    min: [1, 'Quantity must be at least 1']
  },
  unitPrice: {
    type: Number,
    required: true,
    min: [0, 'Unit price cannot be negative']
  },
  lineTotal: {
    type: Number,
    required: true,
    min: [0, 'Line total cannot be negative']
  }
}, { _id: false });

const orderSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  items: {
    type: [orderItemSchema],
    validate: {
      validator: (value) => Array.isArray(value) && value.length > 0,
      message: 'Order must include at least one item'
    }
  },
  totalItems: {
    type: Number,
    required: true,
    min: [1, 'Order must include at least one item']
  },
  subtotal: {
    type: Number,
    required: true,
    min: [0, 'Subtotal cannot be negative']
  },
  handSize: {
    type: String,
    required: [true, 'Hand size is required'],
    trim: true
  },
  region: {
    type: String,
    required: [true, 'Region is required'],
    trim: true
  },
  country: {
    type: String,
    required: [true, 'Country is required'],
    trim: true
  },
  color: {
    type: String,
    required: [true, 'Color is required'],
    trim: true
  },
  customerNote: {
    type: String,
    trim: true,
    maxlength: [500, 'Customer note cannot exceed 500 characters'],
    default: ''
  },
  approvalStatus: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending'
  },
  adminNote: {
    type: String,
    trim: true,
    maxlength: [500, 'Admin note cannot exceed 500 characters'],
    default: ''
  },
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  approvedAt: {
    type: Date,
    default: null
  },
  rejectedAt: {
    type: Date,
    default: null
  },
  paymentStatus: {
    type: String,
    enum: ['not_allowed', 'pending', 'completed'],
    default: 'not_allowed'
  },
  paymentMethod: {
    type: String,
    trim: true,
    default: ''
  },
  paymentReference: {
    type: String,
    trim: true,
    default: ''
  },
  paidAt: {
    type: Date,
    default: null
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ approvalStatus: 1, createdAt: -1 });
orderSchema.index({ paymentStatus: 1, createdAt: -1 });

orderSchema.virtual('workflowStage').get(function getWorkflowStage() {
  if (this.approvalStatus === 'rejected') return 'rejected';
  if (this.paymentStatus === 'completed') return 'paid';
  if (this.approvalStatus === 'approved') return 'approved-awaiting-payment';
  return 'pending-approval';
});

const Order = mongoose.model('Order', orderSchema);

module.exports = Order;
