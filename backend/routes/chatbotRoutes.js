const express = require('express');
const { body } = require('express-validator');
const {
  processChatMessage,
  getChatbotInfo
} = require('../controllers/chatbotController');

const router = express.Router();

const messageValidation = [
  body('message')
    .trim()
    .isLength({ min: 1, max: 500 })
    .withMessage('Message must be between 1 and 500 characters')
];

router.get('/', getChatbotInfo);
router.post('/message', messageValidation, processChatMessage);

module.exports = router;
