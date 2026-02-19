const mongoose = require('mongoose');

const optionField = {
  type: String,
  trim: true,
  required: true
};

const orderCatalogSchema = new mongoose.Schema({
  key: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    default: 'default-order-config'
  },
  handSizes: [optionField],
  regions: [optionField],
  countries: [optionField],
  colors: [optionField],
  paymentMethods: [optionField],
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

const OrderCatalog = mongoose.model('OrderCatalog', orderCatalogSchema);

module.exports = OrderCatalog;
