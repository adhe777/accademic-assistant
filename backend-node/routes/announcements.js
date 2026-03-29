const express = require('express');
const router = express.Router();
const Announcement = require('../models/Announcement');
const User = require('../models/User');
const auth = require('../middleware/auth');

// Create announcement (Admin, HOD, Teacher)
router.post('/', auth, async (req, res) => {
    try {
        const { title, message, course, semester } = req.body;
        const sender_role = req.user.role;
        const sender_email = req.user.sub;

        if (!['Admin', 'HOD', 'Teacher'].includes(sender_role)) {
            return res.status(403).json({ detail: "Not authorized to create announcements." });
        }

        const user = await User.findOne({ email: sender_email });
        if (!user) return res.status(404).json({ detail: "Sender not found" });

        // Teacher/HOD restriction: only their own course
        if ((sender_role === 'Teacher' || sender_role === 'HOD')) {
            const allowedCourses = sender_role === 'Teacher' ? user.courses : [user.department || (user.courses && user.courses[0])];
            if (!allowedCourses.includes(course)) {
                return res.status(403).json({ detail: `You are only authorized for course(s): ${allowedCourses.join(', ')}` });
            }
        }

        const announcement = new Announcement({
            title,
            message,
            sender_id: user._id,
            sender_email: user.email,
            sender_role: sender_role,
            course,
            semester: semester || null
        });

        await announcement.save();
        res.status(201).json(announcement);
    } catch (err) {
        console.error("Error creating announcement:", err);
        res.status(500).json({ detail: "Server Error" });
    }
});

// Get announcements (Filtered by student's course/semester)
router.get('/', auth, async (req, res) => {
    try {
        const user = await User.findOne({ email: req.user.sub });
        if (!user) return res.status(404).json({ detail: "User not found" });

        let query = {};

        if (req.user.role === 'Student') {
            query.course = user.department;
            query.$or = [
                { semester: null },
                { semester: user.semester }
            ];
        } else if (req.user.role === 'Teacher') {
            query.course = { $in: user.courses };
        } else if (req.user.role === 'HOD') {
            query.course = user.department || (user.courses && user.courses[0]);
        }
        // Admin sees all in this GET? Or maybe we have a separate admin route. 
        // Let's allow admin to see all.
        if (req.user.role === 'Admin') query = {};

        const announcements = await Announcement.find(query).sort({ createdAt: -1 }).limit(10);
        res.json(announcements);
    } catch (err) {
        res.status(500).json({ detail: "Server Error" });
    }
});

// Delete announcement
router.delete('/:id', auth, async (req, res) => {
    try {
        const announcement = await Announcement.findById(req.params.id);
        if (!announcement) return res.status(404).json({ detail: "Announcement not found" });

        if (req.user.role !== 'Admin' && announcement.sender_email !== req.user.sub) {
            return res.status(403).json({ detail: "Unauthorized to delete this announcement." });
        }

        await Announcement.findByIdAndDelete(req.params.id);
        res.json({ message: "Announcement deleted" });
    } catch (err) {
        res.status(500).json({ detail: "Server Error" });
    }
});

module.exports = router;
