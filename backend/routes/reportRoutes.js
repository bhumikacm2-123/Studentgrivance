const express = require("express");
const router = express.Router();

const { protect, adminOnly } = require("../middleware/authMiddleware");

const {
  getGrievanceReports
} = require("../controllers/reportController");

router.get("/", protect, adminOnly, getGrievanceReports);

module.exports = router;