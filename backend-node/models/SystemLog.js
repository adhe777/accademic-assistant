const mongoose = require('mongoose');

const SystemLogSchema = new mongoose.Schema({
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    user_email: { type: String, required: true },
    user_name: { type: String, required: true },
    user_role: { type: String, required: true },
    action: { type: String, required: true },
    details: { type: String, required: true },
    course: { type: String, default: null }, // Allows filtering by course (e.g., 'BCA')
    resource_id: { type: String, default: null },
}, { timestamps: true });

// Index for efficient querying by course and time
SystemLogSchema.index({ course: 1, createdAt: -1 });
SystemLogSchema.index({ action: 1 });

module.exports = mongoose.model('SystemLog', SystemLogSchema);
