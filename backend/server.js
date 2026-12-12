
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const path = require("path");
const multer = require("multer");

const connectDB = require("./config/db");

dotenv.config();

const app = express();

// Middleware
app.use(
  cors({
    origin: "http://localhost:5173",
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"]
  })
);

// Parse JSON and form data
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded grievance attachments
app.use(
  "/uploads",
  express.static(path.join(__dirname, "uploads"))
);

// Import routes
const authRoutes = require("./routes/authRoutes");
const grievanceRoutes = require("./routes/grievanceRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const reportRoutes = require("./routes/reportRoutes");

// Register API routes
app.use("/api/auth", authRoutes);
app.use("/api/grievances", grievanceRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/reports", reportRoutes);

app.get("/test-reports", (req, res) => {
  res.json({
    success: true,
    message: "Reports route is accessible!"
  });
});

// Health check
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Student Grievance Portal API is running!"
  });
});

// Handle upload and server errors
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({
      success: false,
      message:
        err.code === "LIMIT_FILE_SIZE"
          ? "File size must not exceed 5 MB."
          : err.message
    });
  }

  if (
    err.message ===
    "Only PDF, JPG, JPEG and PNG files are allowed."
  ) {
    return res.status(400).json({
      success: false,
      message: err.message
    });
  }

  console.error("Server error:", err);

  res.status(500).json({
    success: false,
    message: "Internal server error."
  });
});

// Start server after MongoDB connection
const PORT = process.env.PORT || 5000;

const dns = require("dns").promises;
const tls = require("tls");

async function testMongoNetwork() {
  const host = "ac-pcdravn-shard-00-00.ugm2ikp.mongodb.net";

  try {
    const addresses = await dns.lookup(host, { all: true });
    console.log("DNS test successful:", addresses);

    const socket = tls.connect({
      host,
      port: 27017,
      servername: host,
      minVersion: "TLSv1.2",
      timeout: 10000
    });

    socket.on("secureConnect", () => {
      console.log("TLS test successful");
      socket.end();
    });

    socket.on("error", (error) => {
      console.error("TLS test failed:", error.message);
    });

    socket.on("timeout", () => {
      console.error("TLS test timed out");
      socket.destroy();
    });
  } catch (error) {
    console.error("DNS test failed:", error.message);
  }
}

testMongoNetwork();


const startServer = async () => {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(`Server running at http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
