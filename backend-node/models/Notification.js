const mongoose = require('mongoose');

const NotificationSchema = new mongoose.Schema({
    title: { type: String, required: true },
    message: { type: String, required: true },
    sender_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    sender_email: { type: String, required: true },
    sender_role: { type: String, required: true }, // Admin | HOD | Teacher
    target_role: { type: String, required: true }, // Student | Teacher | HOD | All
    course: { type: String, required: true },       // e.g. 'BCA'
    semester: { type: String, default: null },      // nullable
}, { timestamps: true });

module.exports = mongoose.model('Notification', NotificationSchema);
