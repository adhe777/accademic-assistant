const express = require('express');
const router = express.Router();
const User = require('../models/User');
const auth = require('../middleware/auth');

// Middleware: HOD only
const isHOD = (req, res, next) => {
    if (req.user.role !== 'HOD') {
        return res.status(403).json({ detail: 'HOD access required' });
    }
    next();
};

// Helper: get HOD's department from their user record
async function getHODDepartment(email) {
    const hod = await User.findOne({ email });
    if (!hod) return null;
    // HOD's department is stored in 'department' field (and also first entry in courses[])
    return hod.department || (hod.courses && hod.courses[0]) || null;
}

// GET /api/hod/teachers — List all teachers in this HOD's department
router.get('/teachers', [auth, isHOD], async (req, res) => {
    try {
        const dept = await getHODDepartment(req.user.sub);
        if (!dept) return res.status(400).json({ detail: 'HOD has no department assigned.' });

        const teachers = await User.find({
            role: { $in: ['Teacher', 'HOD'] },
            courses: dept
        }).select('-hashed_password');

        res.json(teachers);
    } catch (err) {
        console.error('HOD /teachers error:', err);
        res.status(500).send('Server Error');
    }
});

// GET /api/hod/teachers/:id — View teacher profile
router.get('/teachers/:id', [auth, isHOD], async (req, res) => {
    try {
        const dept = await getHODDepartment(req.user.sub);
        const teacher = await User.findById(req.params.id).select('-hashed_password');
        if (!teacher) return res.status(404).json({ detail: 'Teacher not found' });

        // Enforce same-department
        if (!teacher.courses.includes(dept) && teacher.department !== dept) {
            return res.status(403).json({ detail: 'Teacher is not in your department' });
        }
        res.json(teacher);
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// PUT /api/hod/teachers/:id/activate — Activate a teacher
router.put('/teachers/:id/activate', [auth, isHOD], async (req, res) => {
    try {
        const dept = await getHODDepartment(req.user.sub);
        const teacher = await User.findById(req.params.id);
        if (!teacher) return res.status(404).json({ detail: 'Teacher not found' });
        if (!teacher.courses.includes(dept) && teacher.department !== dept) {
            return res.status(403).json({ detail: 'Teacher is not in your department' });
        }

        teacher.is_active = true;
        await teacher.save();
        res.json({ message: 'Teacher activated successfully' });
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// PUT /api/hod/teachers/:id/deactivate — Deactivate a teacher
router.put('/teachers/:id/deactivate', [auth, isHOD], async (req, res) => {
    try {
        const dept = await getHODDepartment(req.user.sub);
        const teacher = await User.findById(req.params.id);
        if (!teacher) return res.status(404).json({ detail: 'Teacher not found' });
        if (!teacher.courses.includes(dept) && teacher.department !== dept) {
            return res.status(403).json({ detail: 'Teacher is not in your department' });
        }

        teacher.is_active = false;
        await teacher.save();
        res.json({ message: 'Teacher deactivated successfully' });
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// GET /api/hod/department — Get HOD's department info
router.get('/department', [auth, isHOD], async (req, res) => {
    try {
        const dept = await getHODDepartment(req.user.sub);
        if (!dept) return res.status(400).json({ detail: 'No department assigned' });

        const teacherCount = await User.countDocuments({ role: { $in: ['Teacher', 'HOD'] }, courses: dept });
        const studentCount = await User.countDocuments({ role: 'Student', department: dept, is_active: true });

        res.json({ department: dept, teacher_count: teacherCount, student_count: studentCount });
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

module.exports = router;
