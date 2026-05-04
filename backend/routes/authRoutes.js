const { Router } = require('express');
const { body } = require('express-validator');
const { signup, login } = require('../controllers/authController');

const router = Router();

const emailRule = body('email').isEmail().normalizeEmail().withMessage('Valid email required');
const passwordRule = body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters');

router.post(
  '/signup',
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    emailRule,
    passwordRule,
  ],
  signup
);

router.post(
  '/login',
  [emailRule, body('password').notEmpty().withMessage('Password is required')],
  login
);

module.exports = router;
