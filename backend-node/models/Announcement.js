const mongoose = require('mongoose');

const AnnouncementSchema = new mongoose.Schema({
    title: { type: String, required: true },
    message: { type: String, required: true },
    sender_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    sender_email: { type: String, required: true },
    sender_role: { type: String, required: true },
    course: { type: String, required: true },
    semester: { type: String, default: null } // Optional
}, { timestamps: true });

module.exports = mongoose.model('Announcement', AnnouncementSchema);
