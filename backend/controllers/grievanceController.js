
const Grievance = require("../models/Grievance");
const Notification = require("../models/Notification");

// STUDENT: Submit a new grievance
exports.createGrievance = async (req, res) => {
  try {
    const { title, category, description, priority } = req.body;

    if (!title || !category || !description) {
      return res.status(400).json({
        success: false,
        message: "Title, category and description are required."
      });
    }

    const grievance = await Grievance.create({
      student: req.user.id,
      title,
      category,
      description,
      priority: priority || "Medium",
      attachment: req.file
        ? `/uploads/${req.file.filename}`
        : ""
    });

    res.status(201).json({
      success: true,
      message: "Grievance submitted successfully.",
      grievance
    });
  } catch (error) {
    console.error("Grievance submission error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to submit grievance."
    });
  }
};

// STUDENT: View own grievances
exports.getMyGrievances = async (req, res) => {
  try {
    const grievances = await Grievance.find({
      student: req.user.id
    }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: grievances.length,
      grievances
    });
  } catch (error) {
    console.error("Fetch grievances error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to retrieve grievances."
    });
  }
};

// ADMIN: View all grievances
exports.getAllGrievances = async (req, res) => {
  try {
    const grievances = await Grievance.find()
      .populate("student", "name email studentId department")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: grievances.length,
      grievances
    });
  } catch (error) {
    console.error("Admin fetch error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to retrieve all grievances."
    });
  }
};

// ADMIN: Update grievance status and notify student
exports.updateGrievanceStatus = async (req, res) => {
  try {
    const { status } = req.body;

    const allowedStatuses = [
      "Submitted",
      "Under Review",
      "In Progress",
      "Resolved",
      "Rejected"
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid grievance status."
      });
    }

    const grievance = await Grievance.findById(req.params.id);

    if (!grievance) {
      return res.status(404).json({
        success: false,
        message: "Grievance not found."
      });
    }

    if (grievance.status !== status) {
      grievance.status = status;
      await grievance.save();

      await Notification.create({
        student: grievance.student,
        grievance: grievance._id,
        message: `Your grievance "${grievance.title}" status has been updated to ${status}.`,
        type: "Status Update"
      });
    }

    await grievance.populate(
      "student",
      "name email studentId department"
    );

    res.status(200).json({
      success: true,
      message: "Grievance status updated successfully.",
      grievance
    });
  } catch (error) {
    console.error("Status update error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to update grievance status."
    });
  }
};

// ADMIN: Respond to grievance and notify student
exports.respondToGrievance = async (req, res) => {
  try {
    const { adminResponse } = req.body;

    if (!adminResponse || !adminResponse.trim()) {
      return res.status(400).json({
        success: false,
        message: "Admin response is required."
      });
    }

    const grievance = await Grievance.findById(req.params.id);

    if (!grievance) {
      return res.status(404).json({
        success: false,
        message: "Grievance not found."
      });
    }

    grievance.adminResponse = adminResponse.trim();
    await grievance.save();

    await Notification.create({
      student: grievance.student,
      grievance: grievance._id,
      message: `The administrator has responded to your grievance "${grievance.title}".`,
      type: "Admin Response"
    });

    await grievance.populate(
      "student",
      "name email studentId department"
    );

    res.status(200).json({
      success: true,
      message: "Response sent successfully.",
      grievance
    });
  } catch (error) {
    console.error("Admin response error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to send admin response."
    });
  }
};
