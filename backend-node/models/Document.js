const mongoose = require('mongoose');

const DocumentSchema = new mongoose.Schema({
    filename: { type: String, required: true },
    path: { type: String, required: true },
    uploaded_by: { type: String, required: true }, // email of uploader
    upload_date: { type: Date, default: Date.now },
    context_type: { type: String, required: true }, // 'Syllabus' or 'Personal'
    department: { type: String, required: true }, // Course name
    semester: { type: String, required: true }, // Semester name
    subject: { type: String, required: true }, // Subject Folder name
    extracted_text: { type: String }, // The OCR text used for AI context
    title: { type: String },
    version: { type: Number, default: 1 },
    version_group: { type: String, required: true } // UUID or unique string to group versions
});

module.exports = mongoose.model('Document', DocumentSchema);
