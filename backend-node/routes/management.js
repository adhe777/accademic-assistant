const express = require('express');
const router = express.Router();
const Course = require('../models/Course');
const Semester = require('../models/Semester');
const User = require('../models/User');
const Document = require('../models/Document'); // Assuming there's a Document model for notes
const auth = require('../middleware/auth');

// Middleware to check if user is admin
const isAdmin = (req, res, next) => {
    console.log("isAdmin check:", req.user);
    if (req.user.role !== 'Admin') {
        console.log("Admin check failed: role is", req.user.role);
        return res.status(403).json({ detail: "Admin access required" });
    }
    next();
};

// --- Course Routes ---

// Get all courses
router.get('/courses', async (req, res) => {
    try {
        const courses = await Course.find().sort({ course_name: 1 });
        res.json(courses);
    } catch (err) {
        res.status(500).send("Server Error");
    }
});

router.post('/courses', [auth, isAdmin], async (req, res) => {
    try {
        console.log("POST /courses body:", req.body);
        const { course_name } = req.body;
        if (!course_name) return res.status(400).json({ detail: "Course name is required" });
        
        let course = await Course.findOne({ course_name });
        if (course) return res.status(400).json({ detail: "Course already exists" });

        course = new Course({ course_name });
        await course.save();
        console.log("Course saved successfully:", course);
        res.json(course);
    } catch (err) {
        console.error("Error in POST /courses:", err);
        res.status(500).json({ detail: "Server Error: " + err.message });
    }
});

// Delete course
router.delete('/courses/:id', [auth, isAdmin], async (req, res) => {
    try {
        const course = await Course.findById(req.params.id);
        if (!course) return res.status(404).json({ detail: "Course not found" });

        // Check if students are linked (in department or courses array)
        const studentLinked = await User.findOne({ 
            $or: [
                { department: course.course_name },
                { courses: course.course_name }
            ]
        });
        if (studentLinked) return res.status(400).json({ detail: "Cannot delete course with existing data (Users linked)" });

        // Check if notes are linked
        const noteLinked = await Document.findOne({ department: course.course_name });
        if (noteLinked) return res.status(400).json({ detail: "Cannot delete course with existing data (Notes uploaded)" });

        await Course.findByIdAndDelete(req.params.id);
        // Also delete associated semesters
        await Semester.deleteMany({ course_id: req.params.id });
        
        res.json({ message: "Course deleted successfully" });
    } catch (err) {
        res.status(500).send("Server Error");
    }
});

// --- Semester Routes ---

// Get semesters for a course
router.get('/courses/:id/semesters', async (req, res) => {
    try {
        console.log(`GET /courses/${req.params.id}/semesters requested`);
        const semesters = await Semester.find({ course_id: req.params.id }).sort({ order_number: 1 });
        console.log(`Found ${semesters.length} semesters, returning to client.`);
        res.json(semesters);
    } catch (err) {
        console.error("Error in GET /courses/:id/semesters:", err);
        res.status(500).send("Server Error");
    }
});

// Create semester
router.post('/courses/:id/semesters', [auth, isAdmin], async (req, res) => {
    try {
        const { semester_name, order_number } = req.body;
        const course_id = req.params.id;

        let semester = await Semester.findOne({ course_id, semester_name });
        if (semester) return res.status(400).json({ detail: "Semester already exists for this course" });

        semester = new Semester({ course_id, semester_name, order_number });
        await semester.save();
        res.json(semester);
    } catch (err) {
        res.status(500).send("Server Error");
    }
});

// Delete semester
router.delete('/semesters/:id', [auth, isAdmin], async (req, res) => {
    try {
        const semester = await Semester.findById(req.params.id);
        if (!semester) return res.status(404).json({ detail: "Semester not found" });

        const course = await Course.findById(semester.course_id);
        if (!course) return res.status(404).json({ detail: "Course not found" });

        const noteLinked = await Document.findOne({ 
            department: course.course_name, 
            semester: semester.semester_name 
        });
        if (noteLinked) return res.status(400).json({ detail: "Cannot delete semester with existing data (Notes uploaded)" });

        await Semester.findByIdAndDelete(req.params.id);
        res.json({ message: "Semester deleted successfully" });
    } catch (err) {
        res.status(500).send("Server Error");
    }
});

module.exports = router;
