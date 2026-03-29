const mongoose = require('mongoose');

const AssignmentSchema = new mongoose.Schema({
    title: { type: String, required: true },
    description: { type: String, required: true },
    course: { type: String, required: true },       // Department / Course name e.g. "BCA"
    semester: { type: String, required: true },     // e.g. "Sem 1"
    subject: { type: String, default: null },       // Optional subject filter
    due_date: { type: Date, required: true },
    created_by: { type: String, required: true },   // Teacher email
    created_by_name: { type: String },
}, { timestamps: true });

module.exports = mongoose.model('Assignment', AssignmentSchema);
