const mongoose = require('mongoose');

const ActivityLogSchema = new mongoose.Schema({
    student_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    student_email: { type: String, required: true },
    // action_type: view_note | download_note | ai_query | subject_access | assignment_submit
    action_type: { type: String, required: true },
    resource_id: { type: String, default: null },   // ID of the document/subject/assignment
    subject: { type: String, default: null },
    course: { type: String, required: true },
    semester: { type: String, required: true },
}, { timestamps: true });

// Index for fast per-student lookups
ActivityLogSchema.index({ student_email: 1, createdAt: -1 });
ActivityLogSchema.index({ course: 1, semester: 1, createdAt: -1 });

module.exports = mongoose.model('ActivityLog', ActivityLogSchema);
