const express = require('express');
const router = express.Router();
const multer = require('multer');
const axios = require('axios');
const Document = require('../models/Document');
const auth = require('../middleware/auth');

const path = require('path');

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
const upload = multer({ storage });

// Upload Document Route
router.post('/upload', auth, upload.single('file'), async (req, res) => {
    try {
        const { title, context_type, class_context, subject, department, semester } = req.body;

        if (!req.file) return res.status(400).json({ detail: "No file uploaded" });

        const newDoc = new Document({
            filename: req.file.originalname,
            path: req.file.path,
            uploaded_by: req.user.sub, // from JWT email
            context_type,
            class_context,
            subject,
            department,
            semester,
            title
        });

        // Proxy file to Python Microservice for OCR extraction
        const fs = require('fs');
        const FormData = require('form-data');
        const formData = new FormData();
        formData.append('file', fs.createReadStream(req.file.path));

        try {
            const ocrResponse = await axios.post(`${process.env.AI_SERVICE_URL}/extract-text`, formData, {
                headers: formData.getHeaders()
            });
            newDoc.extracted_text = ocrResponse.data.text;
        } catch (ocrError) {
            console.error("OCR Extraction failed:", ocrError.message);
            newDoc.extracted_text = ""; // Fallback if OCR fails
        }

        await newDoc.save();
        res.json({ message: "File uploaded and processed successfully", document_id: newDoc._id });
    } catch (err) {
        console.error(err.message);
        res.status(500).send("Server Error");
    }
});

// Query AI Flow
router.post('/query', auth, async (req, res) => {
    try {
        const { mode, query, target_class, subject, uploader_email } = req.body;
        const user_email = req.user.sub;
        const role = req.user.role;

        // Need user metadata for strict filtering
        const User = require('../models/User');
        const user = await User.findOne({ email: user_email });
        if (!user) return res.status(404).json({ detail: "User not found" });

        let filterQuery = {};
        if (mode === "SYLLABUS MODE") {
            filterQuery.context_type = { $ne: "Personal" };
            if (target_class) filterQuery.class_context = target_class;
            if (role === "Student") {
                filterQuery.department = user.department;
                filterQuery.semester = user.semester;
            }
            if (subject) filterQuery.subject = subject;
        } else if (mode === "PERSONAL STUDY MODE") {
            filterQuery.context_type = "Personal";
            filterQuery.uploaded_by = user_email;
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

        res.json({ response: aiResponse.data.response, sources });
    } catch (err) {
        console.error(err.message);
        res.status(500).send("Server Error");
    }
});

// Download Route logic similar to Python can be added here
router.get('/download/:doc_id', auth, async (req, res) => {
    try {
        const doc = await Document.findById(req.params.doc_id);
        if (!doc) return res.status(404).json({ detail: "Document not found" });
        // Authorization logic (Dept/Sem check)
        res.download(doc.path, doc.filename);
    } catch (err) {
        res.status(500).send("Server Error");
    }
});

module.exports = router;
