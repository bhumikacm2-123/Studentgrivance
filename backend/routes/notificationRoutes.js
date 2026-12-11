
const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");

const {
  getMyNotifications,
  markNotificationAsRead
} = require("../controllers/notificationController");

// Get logged-in student's notifications
router.get("/", protect, getMyNotifications);

// Mark a notification as read
router.put("/:id/read", protect, markNotificationAsRead);

module.exports = router;
