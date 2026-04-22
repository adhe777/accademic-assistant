const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Assignment = require('../models/Assignment');
const AssignmentSubmission = require('../models/AssignmentSubmission');
const User = require('../models/User');
const ActivityLog = require('../models/ActivityLog');
const SystemLog = require('../models/SystemLog');
const Notification = require('../models/Notification');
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
        if (!teacher) return res.status(404).json({ detail: 'Teacher/HOD record not found.' });

        // Robust Authority Check (Multi-dept and Case-insensitive)
        const requesterDepts = [];
        if (teacher.department) requesterDepts.push(teacher.department.trim());
        if (teacher.courses && teacher.courses.length > 0) {
            requesterDepts.push(...teacher.courses.map(c => c.trim()));
        }
        
        const isAuthorized = requesterDepts.some(d => new RegExp("^" + d + "$", "i").test(course.trim()));

        if (req.user.role === 'Admin') {
            // Admin has global authority
        } else if (req.user.role === 'HOD' || req.user.role === 'Teacher') {
            if (!isAuthorized) {
                return res.status(403).json({ detail: `Unauthorized: You do not have authority over the course "${course}".` });
            }
        } else {
            return res.status(403).json({ detail: 'Insufficient permissions.' });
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

        // System Log
        await new SystemLog({
            user_id: teacher._id,
            user_email: teacher.email,
            user_name: teacher.full_name || teacher.username,
            user_role: teacher.role,
            action: 'Assignment Created',
            details: `Created assignment "${title}"`,
            course: course
        }).save();

        // ─── NOTIFICATION ─────────────────────────────────────────────────────
        try {
            const notif = new Notification({
                title: 'New Assignment Posted',
                message: `Teacher ${teacher.full_name || teacher.username} posted a new assignment: ${title}. Due: ${new Date(due_date).toLocaleDateString()}`,
                sender_id: teacher._id,
                sender_email: teacher.email,
                sender_role: 'Teacher',
                target_role: 'Student',
                course: course,
                semester: semester
            });
            await notif.save();

            // Emit via Socket.IO if available
            const io = req.app.get('io');
            if (io) {
                io.to('student').emit('new_notification', notif.toObject());
            }
        } catch (notifErr) { console.error('Assignment creation notification error:', notifErr); }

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
        
        // If student, check for their submissions to show status
        if (req.user.role === 'Student') {
            const submissions = await AssignmentSubmission.find({ student_email: req.user.sub });
            const assignmentsWithStatus = assignments.map(a => {
                const sub = submissions.find(s => s.assignment_id.toString() === a._id.toString());
                const aObj = a.toObject();
                return { 
                    ...aObj, 
                    submission_status: sub ? sub.status : 'Not Submitted',
                    submission_id: sub ? sub._id : null
                };
            });
            return res.json(assignmentsWithStatus);
        }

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
            
            // Fetch status but hide marks
            const sub = await AssignmentSubmission.findOne({ assignment_id: assignment._id, student_id: user._id });
            const aObj = assignment.toObject();
            return res.json({
                ...aObj,
                submission_status: sub ? sub.status : 'Not Submitted',
                submission_id: sub ? sub._id : null
            });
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
            // Re-upload restriction: Only if Disapproved
            if (existing.status !== 'Disapproved' && existing.status !== 'Not Submitted') {
                return res.status(403).json({ detail: 'You cannot re-upload an assignment that is already submitted or approved.' });
            }

            // Update existing submission and RESET status
            existing.response_text = req.body.response_text || existing.response_text;
            if (req.file) {
                // Delete old file if exists
                if (existing.file_path && fs.existsSync(existing.file_path)) {
                    try { fs.unlinkSync(existing.file_path); } catch (e) { console.error("File cleanup error:", e); }
                }
                existing.file_path = req.file.path;
                existing.file_name = req.file.originalname;
            }
            existing.status = 'Submitted';
            existing.updatedAt = new Date();
            await existing.save();
            return res.json({ message: 'Assignment re-uploaded successfully.', submission: existing });
        }

        const submission = new AssignmentSubmission({
            assignment_id: assignment._id,
            student_id: student._id,
            student_email: student.email,
            student_name: student.full_name || student.username,
            response_text: req.body.response_text || '',
            file_path: req.file ? req.file.path : null,
            file_name: req.file ? req.file.originalname : null,
            status: 'Submitted'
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

        // Role-Based Filtering
        const user = await User.findOne({ email: req.user.sub });
        
        if (req.user.role === 'Teacher' && assignment.created_by !== req.user.sub) {
            return res.status(403).json({ detail: 'Not your assignment.' });
        }

        if (req.user.role === 'HOD') {
            const hodDept = user.department || (user.courses && user.courses[0]);
            if (assignment.course !== hodDept) {
                return res.status(403).json({ detail: 'You can only view assignments for your department.' });
            }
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

        // System Log
        const user = await User.findOne({ email: req.user.sub });
        if (user) {
            await new SystemLog({
                user_id: user._id,
                user_email: user.email,
                user_name: user.full_name || user.username,
                user_role: user.role,
                action: 'Assignment Deleted',
                details: `Deleted assignment "${assignment.title}"`,
                course: assignment.course
            }).save();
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

        const isPreview = req.query.mode === 'preview';
        const absolutePath = path.resolve(submission.file_path);

        if (isPreview) {
            // Send file inline for viewing
            res.sendFile(absolutePath, {
                headers: {
                    'Content-Disposition': 'inline'
                }
            });
        } else {
            // Force download
            res.download(absolutePath, submission.file_name || 'submission');
        }
    } catch (err) {
        console.error('Download error:', err);
        res.status(500).json({ detail: 'Server Error' });
    }
});

// ─── MARK AS IN REVIEW (Teacher / HOD) ────────────────────────────────────────
router.put('/submissions/:sub_id/review', auth, async (req, res) => {
    if (!['Teacher', 'HOD'].includes(req.user.role)) {
        return res.status(403).json({ detail: 'Access denied.' });
    }
    try {
        const submission = await AssignmentSubmission.findById(req.params.sub_id).populate('assignment_id');
        if (!submission) return res.status(404).json({ detail: 'Submission not found.' });

        // Only update if currently 'Submitted'
        if (submission.status === 'Submitted') {
            submission.status = 'In Review';
            await submission.save();
        }
        res.json({ message: 'Submission is now in review.', submission });
    } catch (err) {
        res.status(500).json({ detail: 'Server Error' });
    }
});

// ─── EVALUATE SUBMISSION (Teacher / HOD) ──────────────────────────────────────
router.put('/submissions/:sub_id/evaluate', auth, async (req, res) => {
    if (!['Teacher', 'HOD'].includes(req.user.role)) {
        return res.status(403).json({ detail: 'Only Teachers or HODs can evaluate assignments.' });
    }
    try {
        const { status, marks, teacher_comments } = req.body;
        if (!['Approved', 'Disapproved'].includes(status)) {
            return res.status(400).json({ detail: 'Valid status is required (Approved or Disapproved).' });
        }

        const submission = await AssignmentSubmission.findById(req.params.sub_id).populate('assignment_id');
        if (!submission) return res.status(404).json({ detail: 'Submission not found.' });

        const assignment = submission.assignment_id;
        
        // RBAC: Teacher must own the assignment or HOD must be in same dept
        const user = await User.findOne({ email: req.user.sub });
        if (req.user.role === 'Teacher' && assignment.created_by !== req.user.sub) {
            return res.status(403).json({ detail: 'Not your assignment to evaluate.' });
        }
        if (req.user.role === 'HOD') {
            const hodDept = user.department || (user.courses && user.courses[0]);
            if (assignment.course !== hodDept) {
                return res.status(403).json({ detail: 'Access denied to other departments.' });
            }
        }

        submission.status = status;
        submission.marks = marks !== undefined ? marks : submission.marks;
        submission.teacher_comments = teacher_comments !== undefined ? teacher_comments : submission.teacher_comments;
        await submission.save();

        // ─── NOTIFICATION TO STUDENT ──────────────────────────────────────────
        try {
            const teacher = await User.findOne({ email: req.user.sub });
            const notif = new Notification({
                title: `Assignment ${status}`,
                message: `Your submission for "${assignment.title}" has been ${status.toLowerCase()}. ${marks ? `Marks assigned.` : ''}`,
                sender_id: teacher?._id,
                sender_email: req.user.sub,
                sender_role: req.user.role,
                target_role: 'Student',
                course: assignment.course,
                semester: assignment.semester
            });
            await notif.save();

            const io = req.app.get('io');
            if (io) {
                io.to(submission.student_email).emit('new_notification', notif.toObject());
            }
        } catch (notifErr) { console.error('Evaluation notification error:', notifErr); }

        res.json({ message: `Submission ${status.toLowerCase()} successfully.`, submission });
    } catch (err) {
        console.error('Evaluate submission error:', err);
        res.status(500).json({ detail: 'Server Error' });
    }
});

module.exports = router;
