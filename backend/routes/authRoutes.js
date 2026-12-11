
const express = require("express");
const router = express.Router();

const {
  register,
  login
} = require("../controllers/authController");

// Student registration
router.post("/register", register);

// Student and admin login
router.post("/login", login);

module.exports = router;
