
const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");

// Authentication
const {
  protect,
  adminOnly
} = require("../middleware/authMiddleware");

// Grievance controllers
const {
  createGrievance,
  getMyGrievances,
  getAllGrievances,
  updateGrievanceStatus,
  respondToGrievance
} = require("../controllers/grievanceController");

// Configure file storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, "../uploads"));
  },
  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${extension}`;
    cb(null, uniqueName);
  }
});

// Allow only PDF and image files
const fileFilter = (req, file, cb) => {
  const allowedTypes = [
    "application/pdf",
    "image/jpeg",
    "image/png"
  ];

  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Only PDF, JPG, JPEG and PNG files are allowed."));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024
  }
});

// Student routes
router.post(
  "/",
  protect,
  upload.single("attachment"),
  createGrievance
);

router.get("/my", protect, getMyGrievances);

// Admin routes
router.get(
  "/admin/all",
  protect,
  adminOnly,
  getAllGrievances
);

router.put(
  "/admin/:id/status",
  protect,
  adminOnly,
  updateGrievanceStatus
);

router.put(
  "/admin/:id/respond",
  protect,
  adminOnly,
  respondToGrievance
);

module.exports = router;
