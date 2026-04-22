const express = require('express');
const router = express.Router();
const Course = require('../models/Course');
const Semester = require('../models/Semester');
const User = require('../models/User');
const Document = require('../models/Document');
const SystemLog = require('../models/SystemLog');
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

// Get all courses (with nested semesters for reliability)
router.get('/courses', async (req, res) => {
    try {
        const courses = await Course.find().sort({ course_name: 1 }).lean();
        
        // Fetch semesters for each course with high resilience
        const coursesWithSemesters = await Promise.all(courses.map(async (course) => {
            // First try matching by course_id (the standard way)
            let semesters = await Semester.find({ course_id: course._id }).sort({ order_number: 1 }).lean();
            
            // If no semesters found by ID, try matching by name regex (resilience fallback)
            if (semesters.length === 0) {
                console.log(`No semesters found by ID for ${course.course_name}. Attempting name fallback.`);
                const escapedName = course.course_name.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
                const matchingCourses = await Course.find({ 
                    course_name: { $regex: new RegExp("^" + escapedName + "$", "i") } 
                }).select('_id');
                
                const courseIds = matchingCourses.map(c => c._id);
                semesters = await Semester.find({ 
                    course_id: { $in: courseIds } 
                }).sort({ order_number: 1 }).lean();
            }

            return {
                ...course,
                semesters: semesters
            };
        }));

        res.json(coursesWithSemesters);
    } catch (err) {
        console.error("Error in GET /courses:", err);
        res.status(500).json({ detail: "Server Error during nested course retrieval" });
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

// Get semesters for a course by ID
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

// Get semesters for a course by Name (Helper for Registration/Admin)
router.get('/courses/name/:name/semesters', async (req, res) => {
    try {
        const name = (req.params.name || "").trim();
        console.log(`GET /courses/name/"${name}"/semesters requested.`);
        
        if (!name) return res.json([]);

        const escapedName = name.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
        let course = await Course.findOne({ 
            course_name: { $regex: new RegExp("^" + escapedName + "$", "i") } 
        });

        if (!course) {
            course = await Course.findOne({ course_name: name });
        }
        
        if (!course) {
            console.log(`Course matching "${name}" not found.`);
            return res.json([]);
        }
        
        const semesters = await Semester.find({ course_id: course._id }).sort({ order_number: 1 });
        console.log(`Found ${semesters.length} semesters for course ${course.course_name}.`);
        res.json(semesters);
    } catch (err) {
        console.error("Error in GET /courses/name/:name/semesters:", err);
        res.status(500).send("Server Error");
    }
});

// Diagnostic route
router.get('/debug-data', async (req, res) => {
    try {
        const courses = await Course.find().lean();
        const results = await Promise.all(courses.map(async (c) => {
            const sems = await Semester.find({ course_id: c._id });
            return {
                id: c._id,
                name: c.course_name,
                semesterCount: sems.length,
                semesterNames: sems.map(s => s.semester_name)
            };
        }));
        res.json(results);
    } catch (err) {
        res.status(500).json({ error: err.message });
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

// --- User Management Routes ---

// Get users based on role and department
router.get('/users', auth, async (req, res) => {
    try {
        const user = await User.findOne({ email: req.user.sub });
        if (!user) {
            console.error(`Management: Requester not found for email ${req.user.sub}`);
            return res.status(404).json({ detail: "Requester identity could not be verified" });
        }

        let query = {};
        const role = req.user.role;
        
        // Collect all departments/courses the user is associated with
        const depts = [];
        if (user.department) depts.push(user.department);
        if (user.courses && user.courses.length > 0) depts.push(...user.courses);
        if (user.classes && user.classes.length > 0) depts.push(...user.classes);

        // Remove duplicates and trim
        const uniqueDepts = [...new Set(depts)].map(d => d.trim()).filter(d => d !== '');

        console.log(`Management: ${role} ${user.email} (Depts: ${uniqueDepts.join(', ')}) is fetching users.`);

        if (role === 'Admin') {
            query = {}; // Admin sees everyone
        } else if (role === 'HOD') {
            if (uniqueDepts.length === 0) {
                console.error(`Management: HOD ${user.email} has no department/courses assigned`);
                return res.status(403).json({ detail: "HOD has no department assigned" });
            }
            // Match any document where department or courses matches any of the HOD's uniqueDepts
            query = { 
                $or: [
                    { department: { $in: uniqueDepts.map(d => new RegExp("^" + d + "$", "i")) } },
                    { courses: { $in: uniqueDepts.map(d => new RegExp("^" + d + "$", "i")) } }
                ],
                role: { $in: ['Teacher', 'Student'] } 
            };
        } else if (role === 'Teacher') {
            if (uniqueDepts.length === 0) {
                console.error(`Management: Teacher ${user.email} has no department/course assigned`);
                return res.status(403).json({ detail: "Teacher has no department/course assigned" });
            }
            query = { 
                $or: [
                    { department: { $in: uniqueDepts.map(d => new RegExp("^" + d + "$", "i")) } },
                    { courses: { $in: uniqueDepts.map(d => new RegExp("^" + d + "$", "i")) } }
                ],
                role: 'Student' 
            };
        } else {
            return res.status(403).json({ detail: "Access denied" });
        }

        const users = await User.find(query).select('-hashed_password').sort({ createdAt: -1 });
        console.log(`Management: Returning ${users.length} users for query:`, JSON.stringify(query));
        res.json(users);
    } catch (err) {
        console.error("Management API Error:", err);
        res.status(500).json({ detail: "Server Error during user retrieval" });
    }
});

// Approve User (Decentralized)
router.put('/users/:id/approve', auth, async (req, res) => {
    try {
        const requester = await User.findOne({ email: req.user.sub });
        const target = await User.findById(req.params.id);
        if (!target) return res.status(404).json({ detail: "User not found" });

        const requesterRole = req.user.role;
        const targetDept = target.department ? target.department.trim() : "";

        // Collect all departments/courses the requester is associated with
        const requesterDepts = [];
        if (requester.department) requesterDepts.push(requester.department);
        if (requester.courses && requester.courses.length > 0) requesterDepts.push(...requester.courses);
        
        const isAuthorized = requesterDepts.some(d => new RegExp("^" + d.trim() + "$", "i").test(targetDept));

        if (requesterRole === 'Admin') {
            // Global access
        } else if (requesterRole === 'HOD') {
            if (!isAuthorized || !['Teacher', 'Student'].includes(target.role)) {
                return res.status(403).json({ detail: "Unauthorized to approve users outside your department" });
            }
        } else if (requesterRole === 'Teacher') {
            if (!isAuthorized || target.role !== 'Student') {
                return res.status(403).json({ detail: "Unauthorized to approve users outside your course group" });
            }
        } else {
            return res.status(403).json({ detail: "Insufficient permissions" });
        }

        target.is_active = true;
        await target.save();
        res.json({ message: "User approved successfully", is_active: true });
    } catch (err) {
        res.status(500).json({ detail: "Server Error" });
    }
});

// Toggle Restriction
router.put('/users/:id/restrict', auth, async (req, res) => {
    try {
        const requester = await User.findOne({ email: req.user.sub });
        const target = await User.findById(req.params.id);
        if (!target) return res.status(404).json({ detail: "User not found" });

        const requesterRole = req.user.role;
        const targetDept = target.department ? target.department.trim() : "";

        // Collect all departments/courses the requester is associated with
        const requesterDepts = [];
        if (requester.department) requesterDepts.push(requester.department);
        if (requester.courses && requester.courses.length > 0) requesterDepts.push(...requester.courses);
        
        const isAuthorized = requesterDepts.some(d => new RegExp("^" + d.trim() + "$", "i").test(targetDept));

        if (requesterRole === 'Admin') {
            // Admin has global authority
        } else if (requesterRole === 'HOD') {
            if (!isAuthorized || !['Teacher', 'Student'].includes(target.role)) {
                return res.status(403).json({ detail: "You only have authority over your department staff/students." });
            }
        } else if (requesterRole === 'Teacher') {
            if (!isAuthorized || target.role !== 'Student') {
                return res.status(403).json({ detail: "You only have authority over students in your department/course." });
            }
        } else {
            return res.status(403).json({ detail: "Insufficient permissions" });
        }

        target.is_restricted = !target.is_restricted;
        await target.save();
        res.json({ message: `User ${target.is_restricted ? 'restricted' : 'unrestricted'} successfully`, is_restricted: target.is_restricted });
    } catch (err) {
        res.status(500).json({ detail: "Server Error" });
    }
});

// Remove User (Reject/Delete)
router.delete('/users/:id', auth, async (req, res) => {
    try {
        const requester = await User.findOne({ email: req.user.sub });
        const target = await User.findById(req.params.id);
        if (!target) return res.status(404).json({ detail: "User not found" });

        const requesterRole = req.user.role;
        const targetDept = target.department ? target.department.trim() : "";

        // Collect all departments/courses the requester is associated with
        const requesterDepts = [];
        if (requester.department) requesterDepts.push(requester.department);
        if (requester.courses && requester.courses.length > 0) requesterDepts.push(...requester.courses);
        
        const isAuthorized = requesterDepts.some(d => new RegExp("^" + d.trim() + "$", "i").test(targetDept));

        if (requesterRole === 'Admin') {
            if (target.role === 'Admin') return res.status(403).json({ detail: "Cannot delete another admin" });
        } else if (requesterRole === 'HOD') {
            if (!isAuthorized || !['Teacher', 'Student'].includes(target.role)) {
                return res.status(403).json({ detail: "Unauthorized removal." });
            }
        } else if (requesterRole === 'Teacher') {
            if (!isAuthorized || target.role !== 'Student') {
                return res.status(403).json({ detail: "Unauthorized removal." });
            }
        } else {
            return res.status(403).json({ detail: "Insufficient permissions" });
        }

        await User.findByIdAndDelete(req.params.id);
        res.json({ message: "User record removed successfully" });
    } catch (err) {
        res.status(500).json({ detail: "Server Error" });
    }
});

// --- System Logs Route ---
router.get('/system-logs', [auth, isAdmin], async (req, res) => {
    try {
        const { course } = req.query;
        let query = {};
        if (course && course !== 'All') {
            query.course = course;
        }
        const logs = await SystemLog.find(query).sort({ createdAt: -1 }).limit(500);
        res.json(logs);
    } catch (err) {
        console.error("Error fetching system logs:", err);
        res.status(500).json({ detail: "Server Error" });
    }
});

module.exports = router;
