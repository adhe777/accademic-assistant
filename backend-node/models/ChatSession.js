const mongoose = require('mongoose');

const ChatSessionSchema = new mongoose.Schema({
    student_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    mode: { type: String, enum: ['syllabus', 'personal'], required: true },
    title: { type: String, default: 'New Chat' },
    
    // Metadata varies by mode
    metadata: {
        department: String,  // Syllabus Mode
        semester: String,    // Syllabus Mode
        subject: String,     // Syllabus Mode
        file_name: String,   // Personal Mode
        file_path: String    // Personal Mode (optional ref)
    },
    
    messages: [{
        role: { type: String, enum: ['user', 'ai'], required: true },
        content: { type: String, required: true },
        sources: [String],
        timestamp: { type: Date, default: Date.now }
    }]
}, { timestamps: true });

// Ensure optimized queries for finding sessions for a student/mode
ChatSessionSchema.index({ student_id: 1, mode: 1, updatedAt: -1 });

module.exports = mongoose.model('ChatSession', ChatSessionSchema);
