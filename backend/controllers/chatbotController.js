const Product = require('../models/Product');
const { asyncHandler } = require('../middleware/errorHandler');

const DEFAULT_QUICK_REPLIES = [
  'Show featured products',
  'What is shipping policy?',
  'How can I contact support?',
  'Help with login'
];

const formatCurrency = (value) => {
  const numericValue = Number(value);
  if (!Number.isFinite(numericValue)) {
    return '$0';
  }
  return `$${numericValue.toLocaleString('en-US')}`;
};

const toProductCards = (products = []) => {
  return products.map((product) => ({
    _id: product._id,
    productId: product.productId,
    name: product.name,
    shortDescription: product.shortDescription || product.description || '',
    price: product.price,
    priceLabel: formatCurrency(product.price),
    category: product.category,
    mainImage: product.mainImage,
    stock: product.stock
  }));
};

const containsAny = (text, keywords) => keywords.some((keyword) => text.includes(keyword));
const isGreeting = (text) => /\b(hi|hello|hey)\b/.test(text);

const fetchActiveProducts = async ({ filter = {}, limit = 4, sort = { isFeatured: -1, createdAt: -1 } } = {}) => {
  return Product.find({ isActive: true, ...filter })
    .select('productId name shortDescription description price category mainImage stock')
    .sort(sort)
    .limit(limit);
};

const buildProductReply = (products, fallbackMessage) => {
  if (!products.length) {
    return {
      reply: fallbackMessage,
      quickReplies: DEFAULT_QUICK_REPLIES,
      products: []
    };
  }

  const productNames = products.map((product) => product.name).join(', ');

  return {
    reply: `Here are some options: ${productNames}. You can open any product card for full details.`,
    quickReplies: ['Compare prices', 'Show accessories', 'How to place order?', 'Contact support'],
    products: toProductCards(products)
  };
};

const getCategoryFromMessage = (message) => {
  const categoryMap = {
    'bionic arm': 'bionic-arm',
    'bionic-arm': 'bionic-arm',
    'prosthetic hand': 'prosthetic-hand',
    'prosthetic-hand': 'prosthetic-hand',
    accessories: 'accessories',
    'spare parts': 'spare-parts',
    'spare-part': 'spare-parts',
    'spare-parts': 'spare-parts'
  };

  const matchedEntry = Object.entries(categoryMap).find(([keyword]) => message.includes(keyword));
  return matchedEntry ? matchedEntry[1] : null;
};

const getBotReply = async (rawMessage) => {
  const message = String(rawMessage || '').toLowerCase().trim();

  if (!message) {
    return {
      reply: 'Please type your question so I can help you.',
      quickReplies: DEFAULT_QUICK_REPLIES,
      products: []
    };
  }

  if (isGreeting(message)) {
    return {
      reply: 'Hello. I can help with products, prices, shipping, account issues, and support contact details.',
      quickReplies: DEFAULT_QUICK_REPLIES,
      products: []
    };
  }

  const category = getCategoryFromMessage(message);
  if (category) {
    const categoryProducts = await fetchActiveProducts({
      filter: { category },
      sort: { isFeatured: -1, price: 1 },
      limit: 4
    });

    if (!categoryProducts.length) {
      return {
        reply: `I could not find active products in ${category}. Try "Show featured products" for recommendations.`,
        quickReplies: DEFAULT_QUICK_REPLIES,
        products: []
      };
    }

    return {
      reply: `Here are ${category.replace('-', ' ')} options that are currently active.`,
      quickReplies: ['Show featured products', 'Compare prices', 'Add to cart help'],
      products: toProductCards(categoryProducts)
    };
  }

  if (containsAny(message, ['featured', 'products', 'catalog', 'buy', 'show'])) {
    const featuredProducts = await fetchActiveProducts({
      filter: { isFeatured: true },
      sort: { createdAt: -1 },
      limit: 4
    });

    return buildProductReply(
      featuredProducts,
      'No featured products are available right now. Please check the products page.'
    );
  }

  if (containsAny(message, ['price', 'cost', 'budget', 'cheap', 'affordable'])) {
    const budgetProducts = await fetchActiveProducts({
      sort: { price: 1 },
      limit: 4
    });

    if (!budgetProducts.length) {
      return {
        reply: 'I could not find pricing data right now. Please try again shortly.',
        quickReplies: DEFAULT_QUICK_REPLIES,
        products: []
      };
    }

    const cheapest = budgetProducts[0];
    return {
      reply: `Our pricing starts from ${formatCurrency(cheapest.price)}. I listed some lower-priced options below.`,
      quickReplies: ['Show featured products', 'How to order?', 'Warranty details'],
      products: toProductCards(budgetProducts)
    };
  }

  if (containsAny(message, ['shipping', 'delivery', 'arrive'])) {
    return {
      reply: 'Shipping is available globally. Standard delivery is 5-10 business days based on location. Final shipping details are provided at checkout.',
      quickReplies: ['How to track order?', 'Payment methods', 'Contact support'],
      products: []
    };
  }

  if (containsAny(message, ['warranty', 'guarantee', 'repair', 'service'])) {
    return {
      reply: 'Most bionic arm products include a 1-year warranty. Accessories and spare parts may have different coverage. Contact support for exact warranty by product ID.',
      quickReplies: ['Contact support', 'Show products', 'How to place order?'],
      products: []
    };
  }

  if (containsAny(message, ['payment', 'pay', 'card', 'checkout'])) {
    return {
      reply: 'You can complete purchases from the cart and checkout flow using standard online payment methods enabled by your deployment.',
      quickReplies: ['Go to products', 'How to add to cart?', 'Shipping policy'],
      products: []
    };
  }

  if (containsAny(message, ['login', 'register', 'password', 'account'])) {
    return {
      reply: 'Use Login or Sign Up from the top navigation. If your password is incorrect, contact an admin for reset support.',
      quickReplies: ['Open login page', 'Open register page', 'Contact support'],
      products: []
    };
  }

  if (containsAny(message, ['cart', 'add to cart', 'remove from cart'])) {
    return {
      reply: 'Open a product and use "Add to Cart". You can update quantities from the cart page before checkout.',
      quickReplies: ['Show products', 'Checkout help', 'Shipping policy'],
      products: []
    };
  }

  if (containsAny(message, ['contact', 'support', 'office', 'phone', 'email'])) {
    return {
      reply: 'Support email: support@bionicarm.com. Phone: +1 (555) 010-2030. Colombo office: colombo.office@bionicarm.com, +94 11 234 5678.',
      quickReplies: ['Show Colombo office', 'Shipping policy', 'Show featured products'],
      products: []
    };
  }

  const fallbackProducts = await fetchActiveProducts({
    filter: { isFeatured: true },
    limit: 3
  });

  return {
    reply: 'I can help with products, prices, shipping, warranty, login, and contact support. Try one of the quick actions below.',
    quickReplies: DEFAULT_QUICK_REPLIES,
    products: toProductCards(fallbackProducts)
  };
};

// @desc    Process chatbot message
// @route   POST /api/chatbot/message
// @access  Public
const processChatMessage = asyncHandler(async (req, res) => {
  const message = typeof req.body.message === 'string' ? req.body.message.trim() : '';

  if (!message) {
    return res.status(400).json({
      success: false,
      message: 'Message is required'
    });
  }

  if (message.length > 500) {
    return res.status(400).json({
      success: false,
      message: 'Message cannot exceed 500 characters'
    });
  }

  const response = await getBotReply(message);

  res.json({
    success: true,
    data: {
      ...response,
      timestamp: new Date().toISOString()
    }
  });
});

// @desc    Get chatbot capability details
// @route   GET /api/chatbot
// @access  Public
const getChatbotInfo = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    data: {
      name: 'BionicArm Assistant',
      capabilities: [
        'Product recommendations',
        'Price and category guidance',
        'Shipping and warranty help',
        'Account and cart assistance',
        'Support contact information'
      ],
      quickReplies: DEFAULT_QUICK_REPLIES
    }
  });
});

module.exports = {
  processChatMessage,
  getChatbotInfo
};
