
const Notification = require("../models/Notification");

// STUDENT: Get all notifications
exports.getMyNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find({
      student: req.user.id
    })
      .populate("grievance", "grievanceId title")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: notifications.length,
      unreadCount: notifications.filter(
        (notification) => !notification.isRead
      ).length,
      notifications
    });
  } catch (error) {
    console.error("Notification fetch error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve notifications."
    });
  }
};

// STUDENT: Mark one notification as read
exports.markNotificationAsRead = async (req, res) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      {
        _id: req.params.id,
        student: req.user.id
      },
      { isRead: true },
      { new: true }
    );

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification not found."
      });
    }

    res.status(200).json({
      success: true,
      message: "Notification marked as read.",
      notification
    });
  } catch (error) {
    console.error("Notification update error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to update notification."
    });
  }
};
