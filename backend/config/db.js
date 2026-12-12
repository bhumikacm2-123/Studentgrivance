
const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    const connection = await mongoose.connect(
      process.env.MONGO_URI,
      { serverSelectionTimeoutMS: 15000 }
    );

    console.log("MongoDB connected:", connection.connection.host);
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);

    if (error.reason?.servers) {
      for (const [address, server] of error.reason.servers) {
        console.error("MongoDB server:", address);
        console.error(
          "Server error:",
          server.error?.message || "No detailed error"
        );
      }
    }

    throw error;
  }
};

module.exports = connectDB;
