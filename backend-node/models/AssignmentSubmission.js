const mongoose = require('mongoose');

const AssignmentSubmissionSchema = new mongoose.Schema({
    assignment_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Assignment', required: true },
    student_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    student_email: { type: String, required: true },
    student_name: { type: String },
    response_text: { type: String, default: '' },
    file_path: { type: String, default: null },     // Optional file upload path
    file_name: { type: String, default: null },
    status: { type: String, enum: ['Pending', 'Approved', 'Disapproved'], default: 'Pending' },
    marks: { type: Number, default: null },
    teacher_comments: { type: String, default: '' },
}, { timestamps: true });

// One submission per student per assignment
AssignmentSubmissionSchema.index({ assignment_id: 1, student_id: 1 }, { unique: true });

module.exports = mongoose.model('AssignmentSubmission', AssignmentSubmissionSchema);
