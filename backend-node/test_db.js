const mongoose = require('mongoose');
const User = require('./models/User');
const Course = require('./models/Course');
const Semester = require('./models/Semester');
require('dotenv').config();

async function test() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log("Connected to MongoDB");

        const teacher = await User.findOne({ email: 'teacher@gmail.com' });
        console.log("Teacher Profile:", JSON.stringify(teacher, null, 2));

        if (teacher && teacher.courses && teacher.courses.length > 0) {
            const courseName = teacher.courses[0];
            const course = await Course.findOne({ course_name: courseName });
            console.log(`Found Course for ${courseName}:`, JSON.stringify(course, null, 2));

            if (course) {
                const semesters = await Semester.find({ course_id: course._id });
                console.log(`Semesters found for courseId ${course._id}:`, JSON.stringify(semesters, null, 2));
            }
        } else {
            console.log("Teacher has no courses assigned.");
        }

    } catch (err) {
        console.error("Test Error:", err);
    } finally {
        await mongoose.disconnect();
    }
}

test();
