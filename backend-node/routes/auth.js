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
            is_active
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

// Admin Route to list unapproved users
router.get('/unapproved-users', auth, async (req, res) => {
    if (req.user.role !== 'Admin') return res.status(403).json({ detail: "Admin access required" });
    try {
        const users = await User.find({ is_active: false }).select('-hashed_password');
        res.json(users);
    } catch (err) {
        res.status(500).send("Server Error");
    }
});

module.exports = router;
