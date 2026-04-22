const mongoose = require('mongoose');
const axios = require('axios');
const fs = require('fs');
const FormData = require('form-data');
const crypto = require('crypto');
require('dotenv').config();

const Document = require('../models/Document');

async function reExtract() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log("Connected to MongoDB");

        const docs = await Document.find({ 
            context_type: 'Syllabus',
            $or: [{ extracted_text: "" }, { extracted_text: { $exists: false } }]
        });

        console.log(`Found ${docs.length} documents requiring OCR re-extraction.`);

        for (const doc of docs) {
            console.log(`Processing: ${doc.filename} (${doc._id})...`);
            
            // Fix legacy documents: assign version_group if missing
            if (!doc.version_group) {
                doc.version_group = crypto.randomUUID();
                console.log(`   -> Assigned version_group: ${doc.version_group}`);
            }

            if (!fs.existsSync(doc.path)) {
                console.warn(`    ⚠️ File missing on disk: ${doc.path}`);
                continue;
            }

            const formData = new FormData();
            formData.append('file', fs.createReadStream(doc.path));

            try {
                const response = await axios.post(`${process.env.AI_SERVICE_URL}/extract-text`, formData, {
                    headers: formData.getHeaders()
                });

                if (response.data.text) {
                    doc.extracted_text = response.data.text;
                    await doc.save();
                    console.log(`    ✅ Successfully extracted ${response.data.text.length} characters.`);
                } else {
                    console.warn(`    ⚠️ No text extracted for ${doc.filename}`);
                }
            } catch (err) {
                console.error(`    ❌ Failed to process ${doc.filename}:`, err.message);
            }
        }

        console.log("\nRe-extraction complete.");
        process.exit(0);
    } catch (err) {
        console.error("Migration Major Error:", err);
        process.exit(1);
    }
}

reExtract();
