const mongoose = require('mongoose');

const SubjectSchema = new mongoose.Schema({
    name: { type: String, required: true },
    course_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
    semester_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Semester', required: true },
    created_by: { type: String, required: true } // Teacher email
}, { timestamps: true });

// Ensure unique subject name per course/semester
SubjectSchema.index({ name: 1, course_id: 1, semester_id: 1 }, { unique: true });

module.exports = mongoose.model('Subject', SubjectSchema);
