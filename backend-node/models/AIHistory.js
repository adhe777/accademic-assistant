const mongoose = require('mongoose');

const AIHistorySchema = new mongoose.Schema({
    student_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    student_email: { type: String, required: true },
    question: { type: String, required: true },
    ai_response: { type: String, required: true },
    course: { type: String, required: true },
    semester: { type: String, required: true },
    sources: { type: [String], default: [] }
}, { timestamps: true });

module.exports = mongoose.model('AIHistory', AIHistorySchema);
