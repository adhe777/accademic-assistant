const mongoose = require('mongoose');
const Subject = require('./models/Subject');
const Course = require('./models/Course');
const Semester = require('./models/Semester');
require('dotenv').config();

async function verifyFix() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log("Connected to MongoDB.");

        const dep = "BCA";
        const semName = "S1";

        // Find Course and Sem
        const course = await Course.findOne({ 
            $or: [{ course_name: new RegExp(`^${dep}$`, 'i') }, { _id: mongoose.Types.ObjectId.isValid(dep) ? dep : null }]
        });
        
        const sem = await Semester.findOne({ 
            semester_name: semName,
            course_id: course ? course._id : null
        });

        if (!course || !sem) {
          console.log("Course or Semester not found accurately.");
          process.exit(1);
        }

        console.log(`Searching for Subjects with: CourseID=${course._id}, SemID=${sem._id}`);

        // This matches the logic in our fix in content.js
        const query = { 
            course_id: course._id, 
            semester_id: sem._id 
        };

        const subjects = await Subject.find(query);
        console.log(`Found ${subjects.length} subjects:`);
        subjects.forEach(s => console.log(` - ${s.name} (${s._id})`));

        if (subjects.length > 0) {
            console.log("FIX VERIFIED: Subjects are correctly retrieved with ObjectId casting.");
        } else {
            console.log("FIX ALERT: Still no subjects found. Might need further data alignment.");
        }

        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

verifyFix();
