const express = require('express');
const router = express.Router();
const multer = require('multer');
const axios = require('axios');
const Document = require('../models/Document');
const Subject = require('../models/Subject');
const User = require('../models/User');
const auth = require('../middleware/auth');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const Bookmark = require('../models/Bookmark');
const AIHistory = require('../models/AIHistory');
const ActivityLog = require('../models/ActivityLog');
const SystemLog = require('../models/SystemLog');
const Course = require('../models/Course');
const ChatSession = require('../models/ChatSession');
const Semester = require('../models/Semester');

// Helper: fire-and-forget activity log
async function logActivity(student, actionType, resourceId, subject) {
    try {
        await new ActivityLog({
            student_id: student._id,
            student_email: student.email,
            action_type: actionType,
            resource_id: resourceId || null,
            subject: subject || null,
            course: student.department || 'Unknown',
            semester: student.semester || 'Unknown',
        }).save();
    } catch (e) { console.error('ActivityLog error:', e.message); }
}

// --- Subject Routes ---

// Get subjects for a course and semester
router.get('/subjects', auth, async (req, res) => {
    try {
        const { course_id, semester_id } = req.query;
        if (!course_id || !semester_id) return res.status(400).json({ detail: "course_id and semester_id required" });

        // Explicitly cast to ObjectId to ensure query matches MongoDB format
        const mongoose = require('mongoose');
        const subjects = await Subject.find({ 
            course_id: new mongoose.Types.ObjectId(course_id), 
            semester_id: new mongoose.Types.ObjectId(semester_id) 
        }).sort({ name: 1 });

        // Log subject access for students
        if (req.user.role === 'Student') {
            const user = await User.findOne({ email: req.user.sub });
            if (user) logActivity(user, 'subject_access', course_id, null);
        }
        res.json(subjects);
    } catch (err) {
        res.status(500).send("Server Error");
    }
});

// Create subject (Teacher or HOD)
router.post('/subjects', auth, async (req, res) => {
    if (!['Teacher', 'HOD'].includes(req.user.role)) return res.status(403).json({ detail: "Teacher or HOD access required" });
    try {
        const { name, course_id, semester_id } = req.body;
        console.log("Subject Creation Request:", { name, course_id, semester_id, teacher: req.user.sub });
        
        if (!name || !course_id || !semester_id) {
            return res.status(400).json({ detail: "Name, Course ID, and Semester ID are required" });
        }

        let subject = await Subject.findOne({ name, course_id, semester_id });
        if (subject) return res.status(400).json({ detail: "Subject folder already exists" });

        subject = new Subject({ name, course_id, semester_id, created_by: req.user.sub });
        await subject.save();

        // System Log
        const user = await User.findOne({ email: req.user.sub });
        const courseObj = await Course.findById(course_id);
        const courseName = courseObj ? courseObj.course_name : course_id;
        if (user) {
            await new SystemLog({
                user_id: user._id,
                user_email: user.email,
                user_name: user.full_name || user.username,
                user_role: user.role,
                action: 'Folder Created',
                details: `Created folder "${name}"`,
                course: courseName
            }).save();
        }

        res.json(subject);
    } catch (err) {
        console.error("Error creating subject:", err);
        res.status(500).json({ detail: "Server Error: " + err.message });
    }
});

// Delete subject (Teacher owner, HOD of department, or Admin)
router.delete('/subjects/:id', auth, async (req, res) => {
    try {
        const subject = await Subject.findById(req.params.id);
        if (!subject) return res.status(404).json({ detail: "Subject not found" });

        const user = await User.findById(req.user.sub);
        if (!user) return res.status(404).json({ detail: "User not found" });

        let authorized = false;
        
        // 1. Admin is always authorized
        if (user.role === 'Admin') authorized = true;
        
        // 2. Teacher is authorized if they created it
        if (user.role === 'Teacher' && subject.created_by === req.user.sub) authorized = true;
        
        // 3. HOD is authorized if they are in the same department
        // Note: Subject has course_id. User (HOD) has courses array.
        if (user.role === 'HOD') {
            const course = await Course.findById(subject.course_id);
            if (course && user.courses.includes(course.course_name)) {
                authorized = true;
            }
        }

        if (!authorized) return res.status(403).json({ detail: "Unauthorized to delete this folder" });

        // Cleanup: Delete all documents and physical files inside this subject
        const course = await Course.findById(subject.course_id);
        if (course) {
            const documents = await Document.find({ 
                subject: subject.name, 
                department: course.course_name 
            });

            for (const doc of documents) {
                if (doc.file_path) {
                    const fullPath = path.resolve(doc.file_path);
                    if (fs.existsSync(fullPath)) {
                        fs.unlinkSync(fullPath);
                    }
                }
                await Document.findByIdAndDelete(doc._id);
            }
            console.log(`Cleaned up ${documents.length} documents for subject ${subject.name}`);
        }

        // System Log
        if (user) {
            const courseName = course ? course.course_name : subject.course_id;
            await new SystemLog({
                user_id: user._id,
                user_email: user.email,
                user_name: user.full_name || user.username,
                user_role: user.role,
                action: 'Folder Deleted',
                details: `Deleted folder "${subject.name}" and all its contents`,
                course: courseName
            }).save();
        }

        await Subject.findByIdAndDelete(req.params.id);
        res.json({ message: "Subject folder and all contents deleted successfully" });
    } catch (err) {
        console.error("Delete subject error:", err);
        res.status(500).json({ detail: "Server Error: " + err.message });
    }
});

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const dir = path.join('uploads', 'materials');
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }
        cb(null, dir);
    },
    filename: (req, file, cb) => {
        cb(null, `${Date.now()}-${file.originalname}`);
    }
});
const upload = multer({ 
    storage,
    limits: { fileSize: 25 * 1024 * 1024 } // 25MB limit
});

// Helper for saving document with versioning
async function saveDocWithVersioning(file, metadata, user_email) {
    const { department, semester, subject, context_type, title } = metadata;

    // Find if a file with same name exists in same context
    let existingDoc = await Document.findOne({
        filename: file.originalname,
        department,
        semester,
        subject
    }).sort({ version: -1 });

    let version = 1;
    let version_group = crypto.randomUUID();

    if (existingDoc) {
        version = existingDoc.version + 1;
        version_group = existingDoc.version_group;
    }

    const newDoc = new Document({
        filename: file.originalname,
        path: file.path,
        uploaded_by: user_email,
        context_type: context_type || 'Syllabus',
        department,
        semester,
        subject,
        title: title || file.originalname,
        version,
        version_group
    });

    // Proxy file to Python Microservice for OCR extraction
    const FormData = require('form-data');
    const formData = new FormData();
    formData.append('file', fs.createReadStream(file.path));

    try {
        const ocrResponse = await axios.post(`${process.env.AI_SERVICE_URL}/extract-text`, formData, {
            headers: formData.getHeaders()
        });
        newDoc.extracted_text = ocrResponse.data.text;
    } catch (ocrError) {
        console.error("OCR Extraction failed:", ocrError.message);
        newDoc.extracted_text = "";
    }

    await newDoc.save();
    return newDoc;
}

// Upload Document Route (Single)
router.post('/upload', auth, upload.single('file'), async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ detail: "No file uploaded" });
        const { department, semester, subject } = req.body;

        if (!department || !semester || !subject) {
            if (req.file) fs.unlinkSync(req.file.path);
            return res.status(400).json({ detail: "Course, Semester, and Subject are required." });
        }

        const doc = await saveDocWithVersioning(req.file, req.body, req.user.sub);
        
        // System Log
        const user = await User.findOne({ email: req.user.sub });
        if (user) {
            await new SystemLog({
                user_id: user._id,
                user_email: user.email,
                user_name: user.full_name || user.username,
                user_role: user.role,
                action: 'File Uploaded',
                details: `Uploaded file "${req.file.originalname}" to ${subject}`,
                course: department // department holds course name
            }).save();
        }

        res.json({ message: "File uploaded successfully", document_id: doc._id, version: doc.version });
    } catch (err) {
        console.error("Upload error:", err.message);
        if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
        res.status(500).json({ detail: "Server Error: " + err.message });
    }
});

// Bulk Upload Route
router.post('/bulk-upload', auth, upload.array('files', 20), async (req, res) => {
    // Extend timeout for heavy OCR processing
    req.setTimeout(0); 
    try {
        if (!req.files || req.files.length === 0) return res.status(400).json({ detail: "No files uploaded" });
        const { department, semester, subject, context_type } = req.body;

        if (!department || !semester || !subject) {
            req.files.forEach(f => fs.unlinkSync(f.path));
            return res.status(400).json({ detail: "Course, Semester, and Subject are required." });
        }

        const metadata = { 
            department, 
            semester, 
            subject, 
            context_type,
            title: '' // Use filename as default title for bulk files
        };

        for (const file of req.files) {
            try {
                // Pass a clean metadata object for each file
                const doc = await saveDocWithVersioning(file, metadata, req.user.sub);
                results.push({ filename: file.originalname, id: doc._id, version: doc.version });
            } catch (err) {
                console.error(`Failed to process ${file.originalname}:`, err.message);
                results.push({ filename: file.originalname, error: err.message });
            }
        }

        res.json({ message: "Bulk upload completed", results });
    } catch (err) {
        console.error("Bulk upload error:", err.message);
        res.status(500).json({ detail: "Server Error" });
    }
});

// Delete Document/Material
router.delete('/materials/:id', auth, async (req, res) => {
    try {
        const doc = await Document.findById(req.params.id);
        if (!doc) return res.status(404).json({ detail: "Document not found" });

        // Authorization: Teacher can only delete their own; HOD can delete anything in their dept; Admin can delete anything
        if (req.user.role === 'Teacher' && doc.uploaded_by !== req.user.sub) {
            return res.status(403).json({ detail: "Unauthorized to delete another teacher's notes" });
        }
        if (req.user.role === 'HOD') {
            // HOD can only delete files from their own department
            const hod = await User.findOne({ email: req.user.sub });
            const hodDept = hod && (hod.department || (hod.courses && hod.courses[0]));
            if (doc.department && hodDept && doc.department !== hodDept) {
                return res.status(403).json({ detail: "HOD can only delete files from their own department." });
            }
        }

        if (fs.existsSync(doc.path)) fs.unlinkSync(doc.path);
        // System Log
        const user = await User.findOne({ email: req.user.sub });
        if (user) {
            await new SystemLog({
                user_id: user._id,
                user_email: user.email,
                user_name: user.full_name || user.username,
                user_role: user.role,
                action: 'File Deleted',
                details: `Deleted file "${doc.filename}" from ${doc.subject}`,
                course: doc.department
            }).save();
        }

        await Document.findByIdAndDelete(req.params.id);
        res.json({ message: "Document deleted successfully" });
    } catch (err) {
        console.error("Delete file error:", err);
        res.status(500).json({ detail: "Server Error: " + err.message });
    }
});

// Query AI Flow
router.post('/query', auth, async (req, res) => {
    try {
        const { mode, query, target_class, subject, uploader_email } = req.body;
        const user_email = req.user.sub;
        const role = req.user.role;

        // Need user metadata for strict filtering
        const user = await User.findOne({ email: user_email });
        if (!user) return res.status(404).json({ detail: "User not found" });

        let filterQuery = {};
        if (mode === "Class" || mode === "SYLLABUS MODE") {
            filterQuery.context_type = { $ne: "Personal" };
            
            // Mandatory Selections
            const targetCourse = req.body.target_class || req.body.department || user.department;
            const targetSem = req.body.semester || user.semester;
            
            if (!targetCourse || !targetSem) {
                return res.status(400).json({ detail: "Course and Semester must be specified." });
            }

            filterQuery.department = targetCourse;
            filterQuery.semester = targetSem;

            // Optional Subject filtering but recommended
            if (subject) filterQuery.subject = subject;

            // Strict Role Access
            if (role === "Student" && targetCourse !== user.department) {
                return res.status(403).json({ detail: "You can only access notes for your assigned course." });
            } else if ((role === "Teacher" || role === "HOD") && targetCourse && !user.courses.includes(targetCourse)) {
                return res.status(403).json({ detail: "Not authorized for this course context" });
            }
        } else if (mode === "Personal" || mode === "PERSONAL STUDY MODE") {
            // Personal Study Mode: bypass MongoDB — proxy directly to Python RAG
            const aiResponse = await axios.post(`${process.env.AI_SERVICE_URL}/personal-query`, {
                query,
                user_email
            });
            return res.json({ response: aiResponse.data.response, sources: [] });
        }

        const docs = await Document.find(filterQuery).limit(10);
        let context_text = "";
        let sources = [];

        docs.forEach(doc => {
            context_text += `\n--- Source: ${doc.title || doc.filename} ---\n${doc.extracted_text ? doc.extracted_text.substring(0, 2000) : ''}...\n`;
            sources.push(doc.title || doc.filename);
        });

        if (!context_text) {
            context_text = "No relevant documents found within the allowed context.";
        }

        // Proxy to Python AI microservice
        const aiResponse = await axios.post(`${process.env.AI_SERVICE_URL}/generate-answer`, {
            query,
            context: context_text,
            user_dept: user.department || 'N/A',
            user_sem: user.semester || 'N/A'
        });

        // Save to AI History
        try {
            const history = new AIHistory({
                student_id: user._id,
                student_email: user.email,
                question: query,
                ai_response: aiResponse.data.response,
                course: user.department || targetCourse,
                semester: user.semester || targetSem,
                sources: sources
            });
            await history.save();
        } catch (historyError) {
            console.error("Failed to save AI History:", historyError.message);
        }
        // Log AI query for progress tracking
        if (req.user.role === 'Student') logActivity(user, 'ai_query', null, subject || null);

        res.json({ response: aiResponse.data.response, sources });
    } catch (err) {
        console.error("Query error:", err.message);
        res.status(500).json({ detail: "Server Error: " + err.message });
    }
});

// Context Status route for Student Dashboard
router.get('/context/status', auth, async (req, res) => {
    try {
        const user_email = req.user.sub;
        const user = await User.findOne({ email: user_email });
        if (!user) return res.status(404).json({ detail: "User not found" });

        const syllabus_count = await Document.countDocuments({
            context_type: { $ne: "Personal" },
            class_context: user.department, // Or matching course
            semester: user.semester
        });

        const personal_count = await Document.countDocuments({
            context_type: "Personal",
            uploaded_by: user_email
        });

        res.json({
            syllabus_length: syllabus_count * 1024, // Dummy size for UI or count
            personal_length: personal_count * 1024,
            syllabus_count,
            personal_count
        });
    } catch (err) {
        res.status(500).send("Server Error");
    }
});

// List Documents for Students (LATEST VERSIONS ONLY by default)
router.get('/documents', auth, async (req, res) => {
    try {
        const user = await User.findOne({ email: req.user.sub });
        if (!user) return res.status(404).json({ detail: "User not found" });

        const semester = req.query.semester || user.semester;
        const course = req.query.course || user.department;
        // Log note view for students
        if (req.user.role === 'Student') logActivity(user, 'view_note', null, req.query.subject || null);
        
        // Aggregation to get only the latest version of each version_group
        const docs = await Document.aggregate([
            {
                $match: {
                    context_type: { $ne: "Personal" },
                    department: course,
                    semester: semester
                }
            },
            { $sort: { version: -1 } },
            {
                $group: {
                    _id: "$version_group",
                    latestDoc: { $first: "$$ROOT" }
                }
            },
            {
                $replaceRoot: { newRoot: "$latestDoc" }
            },
            {
                $project: { extracted_text: 0 }
            }
        ]);

        res.json(docs);
    } catch (err) {
        console.error("List documents error:", err);
        res.status(500).send("Server Error");
    }
});

// Get all versions of a document group
router.get('/documents/versions/:group_id', auth, async (req, res) => {
    try {
        const versions = await Document.find({ version_group: req.params.group_id })
            .select('-extracted_text')
            .sort({ version: -1 });
        res.json(versions);
    } catch (err) {
        res.status(500).send("Server Error");
    }
});

// Download/Preview Route
router.get('/download/:doc_id', auth, async (req, res) => {
    try {
        const doc = await Document.findById(req.params.doc_id);
        if (!doc) return res.status(404).json({ detail: "Document not found" });

        // Log access for students
        if (req.user.role === 'Student') {
            const user = await User.findOne({ email: req.user.sub });
            if (user) {
                const action = req.query.preview === 'true' ? 'view_note' : 'download_note';
                logActivity(user, action, doc._id.toString(), doc.subject);
            }
        }

        const fullPath = path.resolve(doc.path);
        
        if (req.query.preview === 'true') {
            // Serve file inline for preview
            res.setHeader('Content-Disposition', `inline; filename="${doc.filename}"`);
            res.setHeader('Content-Type', 'application/pdf');
            return res.sendFile(fullPath);
        }

        // Standard download
        res.download(fullPath, doc.filename);
    } catch (err) {
        console.error("Download error:", err);
        res.status(500).send("Server Error");
    }
});



// --- Search & Bookmarks & AI History ---

// Global Search
router.get('/search', auth, async (req, res) => {
    try {
        const { q, semester } = req.query;
        if (!q) return res.status(400).json({ detail: "Search query required" });

        const user = await User.findOne({ email: req.user.sub });
        if (!user) return res.status(404).json({ detail: "User not found" });

        const course = user.department;
        const sem = semester || user.semester;

        const searchQuery = {
            department: course,
            semester: sem,
            $or: [
                { filename: { $regex: q, $options: 'i' } },
                { title: { $regex: q, $options: 'i' } },
                { subject: { $regex: q, $options: 'i' } },
                { extracted_text: { $regex: q, $options: 'i' } }
            ]
        };

        const results = await Document.find(searchQuery).select('-extracted_text').limit(20);
        res.json(results);
    } catch (err) {
        res.status(500).send("Server Error");
    }
});

// Add Bookmark
router.post('/bookmarks/:file_id', auth, async (req, res) => {
    try {
        const user = await User.findOne({ email: req.user.sub });
        const doc = await Document.findById(req.params.file_id);
        
        if (!doc) return res.status(404).json({ detail: "Document not found" });
        if (doc.department !== user.department) {
            return res.status(403).json({ detail: "You can only bookmark notes from your course." });
        }

        let bookmark = await Bookmark.findOne({ student_id: user._id, file_id: doc._id });
        if (bookmark) return res.status(400).json({ detail: "Already bookmarked" });

        bookmark = new Bookmark({
            student_id: user._id,
            student_email: user.email,
            file_id: doc._id,
            course: doc.department
        });
        await bookmark.save();
        res.json({ message: "Added to favorites" });
    } catch (err) {
        res.status(500).send("Server Error");
    }
});

// Remove Bookmark
router.delete('/bookmarks/:file_id', auth, async (req, res) => {
    try {
        const user = await User.findOne({ email: req.user.sub });
        await Bookmark.findOneAndDelete({ student_id: user._id, file_id: req.params.file_id });
        res.json({ message: "Removed from favorites" });
    } catch (err) {
        res.status(500).send("Server Error");
    }
});

// List Bookmarks
router.get('/bookmarks', auth, async (req, res) => {
    try {
        const user = await User.findOne({ email: req.user.sub });
        const bookmarks = await Bookmark.find({ student_id: user._id }).populate('file_id');
        // Filter out null file_id in case a file was deleted
        const validBookmarks = bookmarks.filter(b => b.file_id).map(b => b.file_id);
        res.json(validBookmarks);
    } catch (err) {
        res.status(500).send("Server Error");
    }
});

// AI History
router.get('/ai-history', auth, async (req, res) => {
    try {
        const history = await AIHistory.find({ student_email: req.user.sub }).sort({ createdAt: -1 }).limit(50);
        res.json(history);
    } catch (err) {
        res.status(500).send("Server Error");
    }
});

router.delete('/ai-history/:id', auth, async (req, res) => {
    try {
        await AIHistory.findOneAndDelete({ _id: req.params.id, student_email: req.user.sub });
        res.json({ message: "History entry deleted" });
    } catch (err) {
        res.status(500).send("Server Error");
    }
});

// ─── AI NOTES GENERATOR ───────────────────────────────────────────────────────
// POST /api/generate-notes
router.post('/generate-notes', auth, async (req, res) => {
    try {
        const { course, semester, subject } = req.body;
        const user = await User.findOne({ email: req.user.sub });
        if (!user) return res.status(404).json({ detail: 'User not found.' });

        // RBAC: Students can only generate for their own course/semester
        const targetCourse = course || user.department;
        const targetSem = semester || user.semester;
        if (!targetCourse || !targetSem) {
            return res.status(400).json({ detail: 'course and semester are required.' });
        }
        if (req.user.role === 'Student' && targetCourse !== user.department) {
            return res.status(403).json({ detail: 'You can only generate notes for your own course.' });
        }

        // Fetch relevant documents
        const filter = { context_type: { $ne: 'Personal' }, department: targetCourse, semester: targetSem };
        if (subject) filter.subject = subject;
        const docs = await Document.find(filter).limit(8);
        if (!docs.length) return res.status(404).json({ detail: 'No notes found for this selection.' });

        let context = '';
        docs.forEach(d => { context += `\n--- [${d.subject}] ${d.title || d.filename} ---\n${(d.extracted_text || '').substring(0, 2000)}\n`; });

        const aiResponse = await axios.post(`${process.env.AI_SERVICE_URL}/generate-notes`, {
            context, user_dept: targetCourse, user_sem: targetSem, subject: subject || 'All Subjects'
        });
        res.json(aiResponse.data);
    } catch (err) {
        console.error('Generate notes error:', err.message);
        res.status(500).json({ detail: 'Server Error: ' + err.message });
    }
});

// ─── AI TOPIC BREAKDOWN ───────────────────────────────────────────────────────
// POST /api/analyze-subject
router.post('/analyze-subject', auth, async (req, res) => {
    try {
        const { course, semester, subject } = req.body;
        if (!subject) return res.status(400).json({ detail: 'subject is required for topic analysis.' });

        const user = await User.findOne({ email: req.user.sub });
        if (!user) return res.status(404).json({ detail: 'User not found.' });

        const targetCourse = course || user.department;
        const targetSem = semester || user.semester;
        if (req.user.role === 'Student' && targetCourse !== user.department) {
            return res.status(403).json({ detail: 'Access denied.' });
        }

        const docs = await Document.find({
            context_type: { $ne: 'Personal' },
            department: targetCourse,
            semester: targetSem,
            subject
        }).limit(5);

        if (!docs.length) return res.status(404).json({ detail: `No notes found for subject: ${subject}` });

        let context = '';
        docs.forEach(d => { context += `\n--- ${d.title || d.filename} ---\n${(d.extracted_text || '').substring(0, 2000)}\n`; });

        const aiResponse = await axios.post(`${process.env.AI_SERVICE_URL}/analyze-subject`, {
            context, subject, user_dept: targetCourse, user_sem: targetSem
        });
        res.json(aiResponse.data);
    } catch (err) {
        console.error('Analyze subject error:', err.message);
        res.status(500).json({ detail: 'Server Error: ' + err.message });
    }
});

// ─── PROGRESS TRACKER ─────────────────────────────────────────────────────────

// GET /api/progress/me — Student's own stats
router.get('/progress/me', auth, async (req, res) => {
    try {
        const user = await User.findOne({ email: req.user.sub });
        if (!user) return res.status(404).json({ detail: 'User not found.' });

        const logs = await ActivityLog.find({ student_email: user.email });

        const summary = {
            total_activities: logs.length,
            notes_viewed: logs.filter(l => l.action_type === 'view_note').length,
            notes_downloaded: logs.filter(l => l.action_type === 'download_note').length,
            ai_queries: logs.filter(l => l.action_type === 'ai_query').length,
            subjects_accessed: logs.filter(l => l.action_type === 'subject_access').length,
            assignments_submitted: logs.filter(l => l.action_type === 'assignment_submit').length,
        };

        // Most accessed subjects
        const subjectCount = {};
        logs.filter(l => l.subject).forEach(l => {
            subjectCount[l.subject] = (subjectCount[l.subject] || 0) + 1;
        });
        const top_subjects = Object.entries(subjectCount)
            .sort(([,a],[,b]) => b - a)
            .slice(0, 5)
            .map(([subject, count]) => ({ subject, count }));

        // Activity over time (last 7 days)
        const now = new Date();
        const weekly = [];
        for (let i = 6; i >= 0; i--) {
            const day = new Date(now);
            day.setDate(day.getDate() - i);
            const dayStr = day.toISOString().split('T')[0];
            const count = logs.filter(l => l.createdAt && l.createdAt.toISOString().startsWith(dayStr)).length;
            weekly.push({ date: dayStr, count });
        }

        res.json({ user: { name: user.full_name, email: user.email, course: user.department, semester: user.semester }, summary, top_subjects, weekly_activity: weekly });
    } catch (err) {
        console.error('Progress/me error:', err);
        res.status(500).json({ detail: 'Server Error' });
    }
});

// GET /api/progress/student/:id — Teacher/HOD/Admin: specific student stats
router.get('/progress/student/:id', auth, async (req, res) => {
    if (!['Teacher', 'HOD', 'Admin'].includes(req.user.role)) {
        return res.status(403).json({ detail: 'Access denied.' });
    }
    try {
        const student = await User.findById(req.params.id);
        if (!student || student.role !== 'Student') return res.status(404).json({ detail: 'Student not found.' });

        const logs = await ActivityLog.find({ student_email: student.email }).sort({ createdAt: -1 });
        const summary = {
            total_activities: logs.length,
            notes_viewed: logs.filter(l => l.action_type === 'view_note').length,
            notes_downloaded: logs.filter(l => l.action_type === 'download_note').length,
            ai_queries: logs.filter(l => l.action_type === 'ai_query').length,
            assignments_submitted: logs.filter(l => l.action_type === 'assignment_submit').length,
        };
        res.json({ student: { name: student.full_name, email: student.email, department: student.department, semester: student.semester }, summary, recent_logs: logs.slice(0, 20) });
    } catch (err) {
        res.status(500).json({ detail: 'Server Error' });
    }
});

// GET /api/progress/class — Teacher/HOD/Admin: all students' stats for a course
router.get('/progress/class', auth, async (req, res) => {
    if (!['Teacher', 'HOD', 'Admin'].includes(req.user.role)) {
        return res.status(403).json({ detail: 'Access denied.' });
    }
    try {
        const { course, semester } = req.query;
        if (!course || !semester) return res.status(400).json({ detail: 'course and semester required.' });

        const students = await User.find({ role: 'Student', department: course, semester }).select('_id email full_name username');
        const results = await Promise.all(students.map(async (s) => {
            const logs = await ActivityLog.find({ student_email: s.email });
            return {
                student_id: s._id,
                name: s.full_name || s.username,
                email: s.email,
                ai_queries: logs.filter(l => l.action_type === 'ai_query').length,
                notes_viewed: logs.filter(l => l.action_type === 'view_note').length,
                notes_downloaded: logs.filter(l => l.action_type === 'download_note').length,
                assignments_submitted: logs.filter(l => l.action_type === 'assignment_submit').length,
                total: logs.length,
            };
        }));
        res.json({ course, semester, students: results.sort((a, b) => b.total - a.total) });
    } catch (err) {
        res.status(500).json({ detail: 'Server Error' });
    }
});

// ─── CHAT SESSION MANAGEMENT ────────────────────────────────────────────────

// GET /api/ai/sessions — List 3 most recent sessions for student/mode
router.get('/ai/sessions', auth, async (req, res) => {
    try {
        const { mode } = req.query;
        if (!mode) return res.status(400).json({ detail: "Mode (syllabus/personal) is required." });
        
        const user = await User.findOne({ email: req.user.sub });
        if (!user) return res.status(404).json({ detail: "User not found" });

        const sessions = await ChatSession.find({ student_id: user._id, mode })
            .sort({ updatedAt: -1 })
            .limit(3);
        
        res.json(sessions);
    } catch (err) {
        res.status(500).json({ detail: "Server Error: " + err.message });
    }
});

// POST /api/ai/sessions — Create new session (auto-deletes 4th oldest)
router.post('/ai/sessions', auth, async (req, res) => {
    try {
        const { mode, metadata } = req.body;
        if (!mode) return res.status(400).json({ detail: "Mode is required." });

        const user = await User.findOne({ email: req.user.sub });
        if (!user) return res.status(404).json({ detail: "User not found" });

        // Auto-cleanup: Enforce 3-session limit per student/mode
        const existingSessions = await ChatSession.find({ student_id: user._id, mode }).sort({ updatedAt: -1 });
        if (existingSessions.length >= 3) {
            // Delete all sessions from the 3rd index onwards (inclusive) to ensure we keep only most recent 2 before adding 1
            const toDelete = existingSessions.slice(2); 
            for (const s of toDelete) {
                await ChatSession.findByIdAndDelete(s._id);
            }
        }

        const newSession = new ChatSession({
            student_id: user._id,
            mode,
            metadata: metadata || {},
            title: metadata?.subject ? `Chat: ${metadata.subject}` : 'New Study Session',
            messages: []
        });

        await newSession.save();
        res.json(newSession);
    } catch (err) {
        res.status(500).json({ detail: "Server Error: " + err.message });
    }
});

// DELETE /api/ai/sessions/:id — Delete specific session
router.delete('/ai/sessions/:id', auth, async (req, res) => {
    try {
        const user = await User.findOne({ email: req.user.sub });
        const session = await ChatSession.findOneAndDelete({ _id: req.params.id, student_id: user._id });
        if (!session) return res.status(404).json({ detail: "Session not found." });
        res.json({ message: "Chat session deleted." });
    } catch (err) {
        res.status(500).json({ detail: "Server Error" });
    }
});

// POST /api/ai/sessions/:id/query — Session-based AI query (REPLACES OLD /query FLOW)
router.post('/ai/sessions/:id/query', auth, async (req, res) => {
    try {
        const { query } = req.body;
        if (!query) return res.status(400).json({ detail: "Query is required." });

        const user = await User.findOne({ email: req.user.sub });
        const session = await ChatSession.findOne({ _id: req.params.id, student_id: user._id });
        if (!session) return res.status(404).json({ detail: "Session not found." });

        let context_text = "";
        let sources = [];

        if (session.mode === 'syllabus') {
            const { department, semester, subject } = session.metadata;
            if (!department || !semester || !subject) {
                return res.status(400).json({ detail: "Syllabus session is missing metadata (Course/Sem/Subject)." });
            }

            // Retrieve notes ONLY for the selected subject context
            const docs = await Document.find({
                context_type: { $ne: "Personal" },
                department: department,
                semester: semester,
                subject: subject
            }).limit(8);

            docs.forEach(doc => {
                context_text += `\n--- Source: ${doc.title || doc.filename} ---\n${doc.extracted_text ? doc.extracted_text.substring(0, 2000) : ''}...\n`;
                sources.push(doc.title || doc.filename);
            });

            if (!context_text) {
                return res.json({ 
                    response: "This information is not available in the selected subject notes.",
                    sources: []
                });
            }
        } else {
            // Personal Mode — Proxy to Python RAG
        }

        // Format chat history for Python service: ["User: ...", "AI: ..."]
        const formattedHistory = session.messages.map(m => 
            `${m.role === 'user' ? 'User' : 'AI'}: ${m.content}`
        );

        // 1. Send to AI (Python Microservice)
        let aiResponse;
        if (session.mode === 'personal') {
            aiResponse = await axios.post(`${process.env.AI_SERVICE_URL}/personal-query`, {
                query,
                user_email: user.email,
                chat_history: formattedHistory
            });
        } else {
            aiResponse = await axios.post(`${process.env.AI_SERVICE_URL}/generate-answer`, {
                query,
                context: context_text,
                user_dept: session.metadata.department,
                user_sem: session.metadata.semester,
                chat_history: formattedHistory // Syllabus mode can also benefit from history if updated later
            });
        }

        const aiMsg = aiResponse.data.response;
        const aiSources = sources;

        // 2. Update Session History
        session.messages.push({ role: 'user', content: query });
        session.messages.push({ role: 'ai', content: aiMsg, sources: aiSources });
        session.title = query.substring(0, 30) + '...'; // Auto-update title from first query
        await session.save();

        res.json({ response: aiMsg, sources: aiSources });
    } catch (err) {
        console.error("Session Query Error:", err.message);
        res.status(500).json({ detail: "Server Error: " + err.message });
    }
});

// ─── PERSONAL STUDY MODE UPLOAD ──────────────────────────────────────────────
const personalUploadStorage = multer.memoryStorage();
const personalUpload = multer({
    storage: personalUploadStorage,
    limits: { fileSize: 20 * 1024 * 1024 }, // 20 MB limit
    fileFilter: (req, file, cb) => {
        if (file.mimetype === 'application/pdf') cb(null, true);
        else cb(new Error('Only PDF files are supported.'));
    }
});

router.post('/personal-upload', auth, personalUpload.single('file'), async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ detail: 'No file uploaded.' });

        console.log(`[AI-PROXY] Uploading ${req.file.originalname} (${req.file.size} bytes) for ${req.user.sub}`);

        const FormData = require('form-data');
        const formData = new FormData();
        
        // Ensure the buffer is sent as a correctly named file field
        formData.append('file', req.file.buffer, {
            filename: req.file.originalname,
            contentType: req.file.mimetype || 'application/pdf',
        });
        formData.append('user_email', req.user.sub);

        const response = await axios.post(`${process.env.AI_SERVICE_URL}/personal-upload`, formData, {
            headers: {
                ...formData.getHeaders(),
            },
            maxContentLength: Infinity,
            maxBodyLength: Infinity,
            timeout: 90000 // Increased to 90s for large PDF chunking
        });

        console.log(`[AI-PROXY] Upload success: ${response.data.chunk_count} chunks created.`);
        res.json(response.data);
    } catch (err) {
        console.error('[AI-PROXY] Upload failed:', err.message);
        if (err.code === 'ECONNABORTED') {
            return res.status(504).json({ detail: "AI Service timed out. The file might be too large or the server is busy." });
        }
        const detail = err.response?.data?.detail || err.message || 'Error processing PDF context.';
        res.status(err.response?.status || 500).json({ detail });
    }
});

router.post('/personal-clear', auth, async (req, res) => {
    try {
        await axios.post(`${process.env.AI_SERVICE_URL}/personal-clear`, {
            user_email: req.user.sub
        });
        res.json({ message: 'Personal study context cleared.' });
    } catch (err) {
        res.status(500).json({ detail: 'Failed to clear session.' });
    }
});

module.exports = router;
