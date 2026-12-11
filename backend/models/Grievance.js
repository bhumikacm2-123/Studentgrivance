
const mongoose = require("mongoose");

const grievanceSchema = new mongoose.Schema(
  {
    grievanceId: {
      type: String,
      unique: true,
      index: true
    },

    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    title: {
      type: String,
      required: true,
      trim: true
    },

    category: {
      type: String,
      required: true,
      enum: [
        "Academic",
        "Examination",
        "Hostel",
        "Library",
        "Infrastructure",
        "Fees",
        "Transport",
        "Harassment",
        "Other"
      ]
    },

    description: {
      type: String,
      required: true,
      trim: true
    },

    priority: {
      type: String,
      enum: ["Low", "Medium", "High", "Urgent"],
      default: "Medium"
    },

    status: {
      type: String,
      enum: [
        "Submitted",
        "Under Review",
        "In Progress",
        "Resolved",
        "Rejected"
      ],
      default: "Submitted"
    },

    attachment: {
  type: String,
  default: ""
},

    adminResponse: {
      type: String,
      default: ""
    }
  },
  { timestamps: true }
);


// Automatically generate a unique grievance ID
grievanceSchema.pre("save", async function () {
  if (!this.isNew || this.grievanceId) return;

  let id;
  let exists = true;

  while (exists) {
    id = `GRV-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
    exists = await mongoose.model("Grievance").exists({
      grievanceId: id
    });
  }

  this.grievanceId = id;
});

module.exports = mongoose.model("Grievance", grievanceSchema);
