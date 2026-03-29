const express = require('express');
const router = express.Router();
const Notification = require('../models/Notification');
const User = require('../models/User');
const auth = require('../middleware/auth');

// ─── SEND NOTIFICATION ─────────────────────────────────────────────────────
// POST /api/notifications/send
router.post('/send', auth, async (req, res) => {
    try {
        const { title, message, target_role, course, semester } = req.body;
        const senderRole = req.user.role;

        if (!title || !message || !target_role || !course) {
            return res.status(400).json({ detail: 'title, message, target_role, and course are required.' });
        }

        // Fetch sender for ID
        const sender = await User.findOne({ email: req.user.sub });
        if (!sender) return res.status(404).json({ detail: 'Sender not found' });

        // ─── Role Access Validation ───────────────────────────────────────────

        if (senderRole === 'Teacher') {
            // Teacher → can only send to Students
            if (target_role !== 'Student') {
                return res.status(403).json({ detail: 'Teachers can only send notifications to Students.' });
            }
            // Teacher → can only send to their own courses
            if (!sender.courses.includes(course)) {
                return res.status(403).json({ detail: `You are not assigned to course "${course}".` });
            }
        } else if (senderRole === 'HOD') {
            // HOD → can send to Teachers or Students in their own department
            const dept = sender.department || (sender.courses && sender.courses[0]);
            if (!dept) return res.status(403).json({ detail: 'HOD has no department assigned.' });
            if (course !== dept) {
                return res.status(403).json({ detail: `You can only send to your department: "${dept}".` });
            }
            if (!['Student', 'Teacher'].includes(target_role)) {
                return res.status(403).json({ detail: 'HOD can only target Students or Teachers.' });
            }
        } else if (senderRole === 'Admin') {
            // Admin → can send to anyone, any course
            const allowedTargets = ['Student', 'Teacher', 'HOD', 'All'];
            if (!allowedTargets.includes(target_role)) {
                return res.status(400).json({ detail: 'Invalid target_role.' });
            }
        } else {
            return res.status(403).json({ detail: 'You do not have permission to send notifications.' });
        }

        // ─── Create Notification ──────────────────────────────────────────────
        const notif = new Notification({
            title,
            message,
            sender_id: sender._id,
            sender_email: sender.email,
            sender_role: senderRole,
            target_role,
            course,
            semester: semester || null,
        });
        await notif.save();

        // ─── Real-Time Delivery via Socket.IO ─────────────────────────────────
        const io = req.app.get('io');
        if (io) {
            const roomTarget = target_role === 'All' ? null : target_role.toLowerCase();
            const eventPayload = { ...notif.toObject() };
            if (roomTarget) {
                io.to(roomTarget).emit('new_notification', eventPayload);
            } else {
                io.emit('new_notification', eventPayload); // broadcast to all
            }
        }

        res.status(201).json({ message: 'Notification sent successfully.', notification: notif });
    } catch (err) {
        console.error('Send notification error:', err);
        res.status(500).json({ detail: 'Server Error: ' + err.message });
    }
});

// ─── INBOX ─────────────────────────────────────────────────────────────────
// GET /api/notifications/inbox
router.get('/inbox', auth, async (req, res) => {
    try {
        const user = await User.findOne({ email: req.user.sub });
        if (!user) return res.status(404).json({ detail: 'User not found' });

        const role = req.user.role;
        const dept = user.department || (user.courses && user.courses[0]);

        let query = {};

        if (role === 'Student') {
            // Student sees notifications targeted at 'Student' or 'All' for their course/semester
            const orClauses = [
                { target_role: 'Student', course: dept },
                { target_role: 'All', course: dept },
            ];
            // If student has a semester, also include semester-matched
            if (user.semester) {
                orClauses.push({ target_role: 'Student', course: dept, semester: null });
            }
            query = {
                $or: orClauses,
                $and: [
                    {
                        $or: [
                            { semester: null },
                            { semester: user.semester }
                        ]
                    }
                ]
            };
        } else if (role === 'Teacher') {
            // Teacher sees notifications targeting 'Teacher' or 'All' in their course(s)
            const teacherCourses = user.courses || [];
            query = {
                target_role: { $in: ['Teacher', 'All'] },
                course: { $in: teacherCourses },
                $or: [
                    { semester: null },
                    { semester: { $exists: false } }
                ]
            };
        } else if (role === 'HOD') {
            // HOD sees notifications targeting 'HOD' or 'All' in their dept
            query = {
                target_role: { $in: ['HOD', 'All'] },
                course: dept,
            };
        } else if (role === 'Admin') {
            // Admin sees everything sent (their sent notifications)
            query = { sender_email: user.email };
        }

        const notifications = await Notification.find(query).sort({ createdAt: -1 }).limit(100);
        res.json(notifications);
    } catch (err) {
        console.error('Inbox error:', err);
        res.status(500).json({ detail: 'Server Error: ' + err.message });
    }
});

// ─── SENT (for sender to see their history) ────────────────────────────────
// GET /api/notifications/sent
router.get('/sent', auth, async (req, res) => {
    try {
        const notifications = await Notification.find({ sender_email: req.user.sub }).sort({ createdAt: -1 });
        res.json(notifications);
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// ─── DELETE ────────────────────────────────────────────────────────────────
// DELETE /api/notifications/:id
router.delete('/:id', auth, async (req, res) => {
    try {
        const notif = await Notification.findById(req.params.id);
        if (!notif) return res.status(404).json({ detail: 'Notification not found' });

        // Only sender or Admin can delete
        if (notif.sender_email !== req.user.sub && req.user.role !== 'Admin') {
            return res.status(403).json({ detail: 'Unauthorized' });
        }

        await Notification.findByIdAndDelete(req.params.id);
        res.json({ message: 'Notification deleted.' });
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// ─── GET ALL COURSES (for send form dropdowns) ────────────────────────────
// GET /api/notifications/courses  (Admin only)
router.get('/courses', auth, async (req, res) => {
    try {
        if (req.user.role !== 'Admin') return res.status(403).json({ detail: 'Admin only' });
        const Course = require('../models/Course');
        const courses = await Course.find().sort({ course_name: 1 });
        res.json(courses);
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

module.exports = router;
