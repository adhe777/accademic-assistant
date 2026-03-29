const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Assignment = require('../models/Assignment');
const AssignmentSubmission = require('../models/AssignmentSubmission');
const User = require('../models/User');
const ActivityLog = require('../models/ActivityLog');
const auth = require('../middleware/auth');

// File upload for submissions
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const dir = path.join('uploads', 'submissions');
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        cb(null, dir);
    },
    filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`)
});
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } }); // 10MB max

// ─── CREATE ASSIGNMENT (Teacher / HOD) ────────────────────────────────────────
router.post('/', auth, async (req, res) => {
    if (!['Teacher', 'HOD'].includes(req.user.role)) {
        return res.status(403).json({ detail: 'Only Teachers or HODs can create assignments.' });
    }
    try {
        const { title, description, course, semester, subject, due_date } = req.body;
        if (!title || !description || !course || !semester || !due_date) {
            return res.status(400).json({ detail: 'title, description, course, semester, and due_date are required.' });
        }

        const teacher = await User.findOne({ email: req.user.sub });
        if (!teacher) return res.status(404).json({ detail: 'Teacher not found.' });

        // RBAC: Teacher can only create for their assigned courses
        if (req.user.role === 'Teacher' && !teacher.courses.includes(course)) {
            return res.status(403).json({ detail: `You are not assigned to course "${course}".` });
        }

        const assignment = new Assignment({
            title,
            description,
            course,
            semester,
            subject: subject || null,
            due_date: new Date(due_date),
            created_by: req.user.sub,
            created_by_name: teacher.full_name || teacher.username,
        });
        await assignment.save();
        res.status(201).json(assignment);
    } catch (err) {
        console.error('Create assignment error:', err);
        res.status(500).json({ detail: 'Server Error: ' + err.message });
    }
});

// ─── LIST ASSIGNMENTS (Student: own course/sem | Teacher: their courses) ───────
router.get('/', auth, async (req, res) => {
    try {
        const user = await User.findOne({ email: req.user.sub });
        if (!user) return res.status(404).json({ detail: 'User not found.' });

        let query = {};
        if (req.user.role === 'Student') {
            query.course = user.department;
            query.semester = user.semester;
        } else if (req.user.role === 'Teacher') {
            query.created_by = req.user.sub;
        } else if (req.user.role === 'HOD') {
            const dept = user.department || (user.courses && user.courses[0]);
            query.course = dept;
        } else if (req.user.role === 'Admin') {
            // Admin sees all — optionally filter by query params
            if (req.query.course) query.course = req.query.course;
        }

        const assignments = await Assignment.find(query).sort({ due_date: 1 });
        res.json(assignments);
    } catch (err) {
        console.error('List assignments error:', err);
        res.status(500).json({ detail: 'Server Error' });
    }
});

// ─── GET SINGLE ASSIGNMENT ─────────────────────────────────────────────────────
router.get('/:id', auth, async (req, res) => {
    try {
        const assignment = await Assignment.findById(req.params.id);
        if (!assignment) return res.status(404).json({ detail: 'Assignment not found.' });

        // Students can only access their course's assignments
        if (req.user.role === 'Student') {
            const user = await User.findOne({ email: req.user.sub });
            if (assignment.course !== user.department || assignment.semester !== user.semester) {
                return res.status(403).json({ detail: 'Access denied.' });
            }
        }
        res.json(assignment);
    } catch (err) {
        res.status(500).json({ detail: 'Server Error' });
    }
});

// ─── SUBMIT ASSIGNMENT (Student) ───────────────────────────────────────────────
router.post('/:id/submit', auth, upload.single('file'), async (req, res) => {
    if (req.user.role !== 'Student') {
        return res.status(403).json({ detail: 'Only students can submit assignments.' });
    }
    try {
        const assignment = await Assignment.findById(req.params.id);
        if (!assignment) return res.status(404).json({ detail: 'Assignment not found.' });

        const student = await User.findOne({ email: req.user.sub });
        if (!student) return res.status(404).json({ detail: 'Student not found.' });

        // RBAC course/sem check
        if (assignment.course !== student.department || assignment.semester !== student.semester) {
            return res.status(403).json({ detail: 'This assignment is not for your course or semester.' });
        }

        // Check for existing submission
        const existing = await AssignmentSubmission.findOne({
            assignment_id: assignment._id,
            student_id: student._id
        });
        if (existing) {
            // Update existing submission
            existing.response_text = req.body.response_text || existing.response_text;
            if (req.file) {
                existing.file_path = req.file.path;
                existing.file_name = req.file.originalname;
            }
            await existing.save();
            return res.json({ message: 'Submission updated.', submission: existing });
        }

        const submission = new AssignmentSubmission({
            assignment_id: assignment._id,
            student_id: student._id,
            student_email: student.email,
            student_name: student.full_name || student.username,
            response_text: req.body.response_text || '',
            file_path: req.file ? req.file.path : null,
            file_name: req.file ? req.file.originalname : null,
        });
        await submission.save();

        // Log activity
        try {
            await new ActivityLog({
                student_id: student._id,
                student_email: student.email,
                action_type: 'assignment_submit',
                resource_id: assignment._id.toString(),
                subject: assignment.subject,
                course: student.department,
                semester: student.semester,
            }).save();
        } catch (logErr) { console.error('Activity log error:', logErr.message); }

        res.status(201).json({ message: 'Assignment submitted successfully.', submission });
    } catch (err) {
        if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
        console.error('Submit assignment error:', err);
        res.status(500).json({ detail: 'Server Error: ' + err.message });
    }
});

// ─── GET SUBMISSIONS FOR AN ASSIGNMENT (Teacher / HOD / Admin) ─────────────────
router.get('/:id/submissions', auth, async (req, res) => {
    if (!['Teacher', 'HOD', 'Admin'].includes(req.user.role)) {
        return res.status(403).json({ detail: 'Access denied.' });
    }
    try {
        const assignment = await Assignment.findById(req.params.id);
        if (!assignment) return res.status(404).json({ detail: 'Assignment not found.' });

        // Teacher can only view their own assignment's submissions
        if (req.user.role === 'Teacher' && assignment.created_by !== req.user.sub) {
            return res.status(403).json({ detail: 'Not your assignment.' });
        }

        const submissions = await AssignmentSubmission.find({ assignment_id: req.params.id })
            .sort({ createdAt: -1 });
        res.json(submissions);
    } catch (err) {
        res.status(500).json({ detail: 'Server Error' });
    }
});

// ─── DELETE ASSIGNMENT (Teacher: own | HOD: dept | Admin: all) ─────────────────
router.delete('/:id', auth, async (req, res) => {
    if (!['Teacher', 'HOD', 'Admin'].includes(req.user.role)) {
        return res.status(403).json({ detail: 'Access denied.' });
    }
    try {
        const assignment = await Assignment.findById(req.params.id);
        if (!assignment) return res.status(404).json({ detail: 'Assignment not found.' });

        if (req.user.role === 'Teacher' && assignment.created_by !== req.user.sub) {
            return res.status(403).json({ detail: 'You can only delete your own assignments.' });
        }

        await Assignment.findByIdAndDelete(req.params.id);
        await AssignmentSubmission.deleteMany({ assignment_id: req.params.id });
        res.json({ message: 'Assignment and all submissions deleted.' });
    } catch (err) {
        res.status(500).json({ detail: 'Server Error' });
    }
});

// ─── DOWNLOAD SUBMISSION FILE ──────────────────────────────────────────────────
router.get('/submissions/:sub_id/download', auth, async (req, res) => {
    try {
        const submission = await AssignmentSubmission.findById(req.params.sub_id);
        if (!submission) return res.status(404).json({ detail: 'Submission not found.' });
        if (!submission.file_path) return res.status(404).json({ detail: 'No file attached.' });

        // Only teacher/admin or the student themselves
        if (req.user.role === 'Student' && submission.student_email !== req.user.sub) {
            return res.status(403).json({ detail: 'Access denied.' });
        }
        res.download(submission.file_path, submission.file_name || 'submission');
    } catch (err) {
        res.status(500).json({ detail: 'Server Error' });
    }
});

module.exports = router;
