const mongoose = require('mongoose');

const BookmarkSchema = new mongoose.Schema({
    student_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    student_email: { type: String, required: true },
    file_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Document', required: true },
    course: { type: String, required: true }
}, { timestamps: true });

module.exports = mongoose.model('Bookmark', BookmarkSchema);
