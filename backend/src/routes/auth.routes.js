const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const authRateLimiter = require('../middleware/authRateLimiter');

// Public authentication endpoints with dedicated rate limiting
router.post('/api/v1/auth/register', authRateLimiter, authController.register);
router.post('/api/v1/auth/login', authRateLimiter, authController.login);
router.get('/api/v1/auth/google', authRateLimiter, authController.startGoogleLogin);
router.get('/api/v1/auth/google/callback', authController.googleCallback);
router.post('/api/v1/auth/logout', authController.logout);

// Protected session & profile endpoints
router.get('/api/v1/auth/me', authController.getCurrentUser);
router.put('/api/v1/auth/profile', authController.updateProfile);
router.put('/api/v1/auth/password', authController.changePassword);

module.exports = router;
