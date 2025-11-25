const express = require('express');
const router = express.Router();
const bookingController = require('../controllers/bookingController');

// Middleware optional
const jwt = require("jsonwebtoken");
const User = require('../models/User');

const optionalAuth = async (req, res, next) => {
  try {
    let token;
    const authHeader = req.header("Authorization");
    if (authHeader && authHeader.startsWith("Bearer")) {
      token = authHeader.replace("Bearer ", "");
    } else if (req.cookies.token) {
      token = req.cookies.token;
    }

    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || "secretkey");
      const user = await User.findById(decoded.id).select('-password');
      if (user) req.user = user;
    }
  } catch (err) {
    // Ignore auth errors
  }
  next();
};

// Routes
router.post('/checkout', optionalAuth, bookingController.checkout);
router.get('/', optionalAuth, bookingController.listOfUser);
router.get('/:id', bookingController.detail);

module.exports = router;
