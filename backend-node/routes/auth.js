const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const User = require('../models/User');
const auth = require('../middleware/auth');

const fs = require('fs');

const path = require('path');

// Setup multer for ID card uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const dir = path.join('uploads', 'id_cards');
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }
        cb(null, dir);
    },
    filename: (req, file, cb) => {
        cb(null, `${Date.now()}-${file.originalname}`);
    }
});
const upload = multer({ storage });

// Register Route
router.post('/register', upload.single('file'), async (req, res) => {
    console.log("Registration Request Body:", req.body);
    console.log("Registration File:", req.file);
    try {
        const { username, email, password, role, full_name, department, roll_number, year_class, semester, employee_id } = req.body;

        let user = await User.findOne({ email: email.toLowerCase() });
        if (user) return res.status(400).json({ detail: "User already exists" });

        const salt = await bcrypt.genSalt(10);
        const hashed_password = await bcrypt.hash(password, salt);

        const id_card = req.file ? req.file.path : null;
        const is_active = role === 'Admin' ? true : false;

        const userCourses = req.body.courses ? (Array.isArray(req.body.courses) ? req.body.courses : [req.body.courses]) : [];
        const userClasses = req.body.classes ? (Array.isArray(req.body.classes) ? req.body.classes : [req.body.classes]) : [];

        user = new User({
            username,
            email: email.toLowerCase(),
            role: role || 'Student',
            hashed_password,
            full_name,
            department,
            roll_number,
            year_class,
            semester,
            employee_id,
            id_card,
            is_active,
            courses: userCourses,
            classes: userClasses
        });

        await user.save();

        const payload = { sub: user.email, role: user.role };
        const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1h' });

        res.json({ access_token: token, token_type: 'bearer', user_id: user.id, role: user.role, email: user.email });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// Login Route
router.post('/token', async (req, res) => {
    console.log("Login Request Body:", JSON.stringify(req.body, null, 2));
    try {
        const { username, password } = req.body;

        console.log(`Attempting login for: ${username}`);

        const emailLookup = username ? username.toLowerCase() : "";
        let user = await User.findOne({ email: emailLookup });

        if (!user) {
            console.log(`Email lookup failed for ${emailLookup}, trying username lookup...`);
            user = await User.findOne({ username: username });
        }

        if (!user) {
            console.log("No user found with that email or username.");
            return res.status(401).json({ detail: "Invalid Credentials" });
        }

        console.log(`User found: ${user.email}, Role: ${user.role}, IsActive: ${user.is_active}`);

        const isMatch = await bcrypt.compare(password, user.hashed_password);
        console.log(`Password match status: ${isMatch}`);

        if (!isMatch) {
            console.log("Password does not match.");
            return res.status(401).json({ detail: "Invalid Credentials" });
        }

        if (!user.is_active) {
            console.log("Account is not active.");
            return res.status(400).json({ detail: "Account pending approval" });
        }

        const payload = { sub: user.email, role: user.role };
        const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1h' });

        res.json({
            access_token: token,
            token_type: 'bearer',
            user_id: user.id,
            role: user.role,
            email: user.email,
            department: user.department,
            semester: user.semester
        });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// Current User profile route
router.get('/me', auth, async (req, res) => {
    try {
        const user = await User.findOne({ email: req.user.sub }).select('-hashed_password');
        if (!user) return res.status(404).json({ detail: "User not found" });
        res.json(user);
    } catch (err) {
        console.error(err.message);
        res.status(500).send("Server Error");
    }
});

// Admin Route to list unapproved users (Alternative name for frontend compatibility)
router.get('/pending-users', auth, async (req, res) => {
    if (req.user.role !== 'Admin') return res.status(403).json({ detail: "Admin access required" });
    try {
        const users = await User.find({ is_active: false }).select('-hashed_password');
        res.json(users);
    } catch (err) {
        res.status(500).send("Server Error");
    }
});

router.get('/unapproved-users', auth, async (req, res) => {
    if (req.user.role !== 'Admin') return res.status(403).json({ detail: "Admin access required" });
    try {
        const users = await User.find({ is_active: false }).select('-hashed_password');
        res.json(users);
    } catch (err) {
        res.status(500).send("Server Error");
    }
});

// Admin Route to list ALL users (for User Directory)
router.get('/users', auth, async (req, res) => {
    if (req.user.role !== 'Admin') return res.status(403).json({ detail: "Admin access required" });
    try {
        const users = await User.find({}).select('-hashed_password');
        res.json(users);
    } catch (err) {
        res.status(500).send("Server Error");
    }
});

// Approve User
router.put('/approve/:id', auth, async (req, res) => {
    if (req.user.role !== 'Admin') return res.status(403).json({ detail: "Admin access required" });
    try {
        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ detail: "User not found" });
        user.is_active = true;
        await user.save();
        res.json({ message: "User approved successfully" });
    } catch (err) {
        res.status(500).send("Server Error");
    }
});

// Reject User (Delete)
router.put('/reject/:id', auth, async (req, res) => {
    if (req.user.role !== 'Admin') return res.status(403).json({ detail: "Admin access required" });
    try {
        const user = await User.findByIdAndDelete(req.params.id);
        if (!user) return res.status(404).json({ detail: "User not found" });
        res.json({ message: "User application rejected and removed" });
    } catch (err) {
        res.status(500).send("Server Error");
    }
});

// Update User Role (Admin only — HOD can only be set by Admin)
router.put('/users/:id/role', auth, async (req, res) => {
    if (req.user.role !== 'Admin') return res.status(403).json({ detail: "Admin access required" });
    try {
        const { role } = req.body;
        const validRoles = ['Student', 'Teacher', 'HOD', 'Admin'];
        if (!validRoles.includes(role)) {
            return res.status(400).json({ detail: `Invalid role. Must be one of: ${validRoles.join(', ')}` });
        }
        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ detail: "User not found" });
        user.role = role;
        await user.save();
        res.json({ message: `Role updated to ${role}`, user: { _id: user._id, role: user.role, email: user.email } });
    } catch (err) {
        res.status(500).send("Server Error");
    }
});


// Delete User
router.delete('/users/:id', auth, async (req, res) => {
    if (req.user.role !== 'Admin') return res.status(403).json({ detail: "Admin access required" });
    try {
        await User.findByIdAndDelete(req.params.id);
        res.json({ message: "User deleted successfully" });
    } catch (err) {
        res.status(500).send("Server Error");
    }
});

// Update User Semester
router.put('/users/:id/semester', auth, async (req, res) => {
    if (req.user.role !== 'Admin') return res.status(403).json({ detail: "Admin access required" });
    try {
        const { semester } = req.body;
        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ detail: "User not found" });
        user.semester = semester;
        await user.save();
        res.json({ message: "Semester updated successfully", semester: user.semester });
    } catch (err) {
        res.status(500).send("Server Error");
    }
});

// Update User Courses/Classes
router.put('/users/:id/classes', auth, async (req, res) => {
    if (req.user.role !== 'Admin') return res.status(403).json({ detail: "Admin access required" });
    try {
        const { classes } = req.body;
        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ detail: "User not found" });
        user.courses = classes; // Update courses
        user.classes = classes; // Maintain classes for legacy/student sync
        await user.save();
        res.json({ message: "Permissions updated successfully", courses: user.courses, classes: user.classes });
    } catch (err) {
        res.status(500).send("Server Error");
    }
});

// Get Admin Analytics
router.get('/analytics', auth, async (req, res) => {
    if (req.user.role !== 'Admin') return res.status(403).json({ detail: "Admin access required" });
    try {
        const User = require('../models/User');
        const Document = require('../models/Document');
        const Subject = require('../models/Subject');
        const AIHistory = require('../models/AIHistory');
        const Bookmark = require('../models/Bookmark');

        // User metrics
        const totalUsers = await User.countDocuments();
        const roleCounts = await User.aggregate([
            { $group: { _id: "$role", count: { $sum: 1 } } }
        ]);
        const deptCounts = await User.aggregate([
            { $group: { _id: "$department", count: { $sum: 1 } } }
        ]);

        // Content metrics
        const totalNotes = await Document.countDocuments({ context_type: { $ne: 'Personal' } });
        const totalSubjects = await Subject.countDocuments();
        
        // Interaction metrics
        const totalAIHistory = await AIHistory.countDocuments();
        const bookmarksCount = await Bookmark.countDocuments();

        const analytics = {
            totalUsers,
            usersByRole: roleCounts.reduce((acc, curr) => ({ ...acc, [curr._id]: curr.count }), {}),
            usersByDepartment: deptCounts.reduce((acc, curr) => ({ ...acc, [curr._id || 'General']: curr.count }), {}),
            totalNotes,
            totalSubjects,
            totalAIHistory,
            bookmarksCount
        };

        res.json(analytics);
    } catch (err) {
        console.error("Analytics error:", err);
        res.status(500).send("Server Error");
    }
});

// ─── PROFILE UPDATE WORKFLOW (EXTENDED) ───────────────────────────────────

// Request Profile Change (Name and/or ID Card)
router.post('/profile/update-request', [auth, upload.single('file')], async (req, res) => {
    try {
        const { full_name } = req.body;
        const user = await User.findOne({ email: req.user.sub });
        if (!user) return res.status(404).json({ detail: "User not found" });

        // If Admin, update directly
        if (req.user.role === 'Admin') {
            if (full_name) user.full_name = full_name;
            if (req.file) user.id_card = req.file.path;
            await user.save();
            return res.json({ message: "Profile updated directly (Admin)", user });
        }

        // Others: Set to pending
        if (full_name) user.pending_full_name = full_name;
        if (req.file) user.pending_id_card = req.file.path;
        
        await user.save();
        res.json({ message: "Verification request submitted", user });
    } catch (err) {
        console.error(err);
        res.status(500).send("Server Error");
    }
});

// Update Direct Personal Info (No approval needed)
router.post('/profile/update-info', auth, async (req, res) => {
    try {
        const { age, blood_group, address, phone_number } = req.body;
        const user = await User.findOne({ email: req.user.sub });
        if (!user) return res.status(404).json({ detail: "User not found" });

        if (age !== undefined) user.age = age;
        if (blood_group !== undefined) user.blood_group = blood_group;
        if (address !== undefined) user.address = address;
        if (phone_number !== undefined) user.phone_number = phone_number;

        await user.save();
        res.json({ message: "Profile information updated", user });
    } catch (err) {
        res.status(500).send("Server Error");
    }
});

// Get pending change requests based on role authority
router.get('/profile/pending-requests', auth, async (req, res) => {
    try {
        const requester = await User.findOne({ email: req.user.sub });
        if (!requester) return res.status(404).json({ detail: "Requester not found" });

        const role = req.user.role;
        const depts = [];
        if (requester.department) depts.push(requester.department.trim());
        if (requester.courses && requester.courses.length > 0) depts.push(...requester.courses.map(c => c.trim()));
        const uniqueDepts = [...new Set(depts)].filter(d => d !== '');

        let query = { 
            $or: [
                { pending_id_card: { $ne: null } },
                { pending_full_name: { $ne: null } }
            ]
        };

        if (role === 'Admin') {
            // Admin sees all
        } else if (role === 'HOD') {
            query.department = { $in: uniqueDepts.map(d => new RegExp("^" + d + "$", "i")) };
            query.role = { $in: ['Teacher', 'Student'] };
        } else if (role === 'Teacher') {
            query.department = { $in: uniqueDepts.map(d => new RegExp("^" + d + "$", "i")) };
            query.role = 'Student';
        } else {
            return res.status(403).json({ detail: "Unauthorized" });
        }

        const requests = await User.find(query).select('full_name email role department id_card pending_id_card pending_full_name');
        res.json(requests);
    } catch (err) {
        res.status(500).send("Server Error");
    }
});

// Alias for backward compatibility if needed during transition
router.get('/profile/pending-id-requests', auth, async (req, res) => res.redirect('/auth/profile/pending-requests'));

// Approve Change Request
router.put('/profile/approve-request/:id', auth, async (req, res) => {
    try {
        const requester = await User.findOne({ email: req.user.sub });
        const target = await User.findById(req.params.id);
        if (!target) return res.status(404).json({ detail: "Request target not found" });

        const requesterRole = req.user.role;
        const targetDept = target.department ? target.department.trim() : "";
        const depts = [];
        if (requester.department) depts.push(requester.department.trim());
        if (requester.courses && requester.courses.length > 0) depts.push(...requester.courses.map(c => c.trim()));
        const isAuthorized = depts.some(d => new RegExp("^" + d + "$", "i").test(targetDept));

        let authorized = false;
        if (requesterRole === 'Admin') authorized = true;
        else if (requesterRole === 'HOD' && isAuthorized && ['Teacher', 'Student'].includes(target.role)) authorized = true;
        else if (requesterRole === 'Teacher' && isAuthorized && target.role === 'Student') authorized = true;

        if (!authorized) return res.status(403).json({ detail: "Unauthorized" });

        // Apply changes
        if (target.pending_full_name) {
            target.full_name = target.pending_full_name;
            target.pending_full_name = null;
        }
        if (target.pending_id_card) {
            target.id_card = target.pending_id_card;
            target.pending_id_card = null;
        }
        
        await target.save();
        res.json({ message: "Verification request approved", user: target });
    } catch (err) {
        res.status(500).send("Server Error");
    }
});

// Reject Change Request
router.delete('/profile/reject-request/:id', auth, async (req, res) => {
    try {
        const requester = await User.findOne({ email: req.user.sub });
        const target = await User.findById(req.params.id);
        if (!target) return res.status(404).json({ detail: "User not found" });

        const requesterRole = req.user.role;
        const targetDept = target.department ? target.department.trim() : "";
        const depts = [];
        if (requester.department) depts.push(requester.department.trim());
        if (requester.courses && requester.courses.length > 0) depts.push(...requester.courses.map(c => c.trim()));
        const isAuthorized = depts.some(d => new RegExp("^" + d + "$", "i").test(targetDept));

        let authorized = false;
        if (requesterRole === 'Admin') authorized = true;
        else if (requesterRole === 'HOD' && isAuthorized && ['Teacher', 'Student'].includes(target.role)) authorized = true;
        else if (requesterRole === 'Teacher' && isAuthorized && target.role === 'Student') authorized = true;

        if (!authorized) return res.status(403).json({ detail: "Unauthorized" });

        target.pending_id_card = null;
        target.pending_full_name = null;
        await target.save();

        res.json({ message: "Request rejected" });
    } catch (err) {
        res.status(500).send("Server Error");
    }
});

module.exports = router;
