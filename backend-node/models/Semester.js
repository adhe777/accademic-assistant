const mongoose = require('mongoose');

const SemesterSchema = new mongoose.Schema({
    course_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
    semester_name: { type: String, required: true },
    order_number: { type: Number, required: true },
}, { timestamps: true });

// Ensure unique semester name per course
SemesterSchema.index({ course_id: 1, semester_name: 1 }, { unique: true });

module.exports = mongoose.model('Semester', SemesterSchema);
