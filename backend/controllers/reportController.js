
const Grievance = require("../models/Grievance");

// Get grievance report and analytics
exports.getGrievanceReports = async (req, res) => {
  try {
    const total = await Grievance.countDocuments();

    const resolved = await Grievance.countDocuments({
      status: "Resolved"
    });

    const rejected = await Grievance.countDocuments({
      status: "Rejected"
    });

    const pending = await Grievance.countDocuments({
      status: {
        $in: ["Submitted", "Under Review", "In Progress"]
      }
    });

    // Group grievances by status
    const byStatus = await Grievance.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ]);

    // Group grievances by category
    const byCategory = await Grievance.aggregate([
      {
        $group: {
          _id: "$category",
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ]);

    // Group grievances by priority
    const byPriority = await Grievance.aggregate([
      {
        $group: {
          _id: "$priority",
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ]);

    // Monthly reports for the last six months
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    sixMonthsAgo.setDate(1);
    sixMonthsAgo.setHours(0, 0, 0, 0);

    const monthly = await Grievance.aggregate([
      {
        $match: {
          createdAt: { $gte: sixMonthsAgo }
        }
      },
      {
        $group: {
          _id: {
            year: { $year: "$createdAt" },
            month: { $month: "$createdAt" }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { "_id.year": 1, "_id.month": 1 } }
    ]);

    res.status(200).json({
      success: true,
      summary: {
        total,
        resolved,
        pending,
        rejected
      },
      byStatus,
      byCategory,
      byPriority,
      monthly
    });

  } catch (error) {
    console.error("Report error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to generate grievance reports."
    });
  }
};
