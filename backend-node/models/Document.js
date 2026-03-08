const mongoose = require('mongoose');

const DocumentSchema = new mongoose.Schema({
    filename: { type: String, required: true },
    path: { type: String, required: true },
    uploaded_by: { type: String, required: true }, // email of uploader
    upload_date: { type: Date, default: Date.now },
    context_type: { type: String, required: true }, // 'Syllabus' or 'Personal'
    class_context: { type: String }, // Target class (e.g., 'BCA Sem 1')
    department: { type: String },
    semester: { type: String },
    subject: { type: String },
    extracted_text: { type: String }, // The OCR text used for AI context
    title: { type: String }
});

module.exports = mongoose.model('Document', DocumentSchema);
