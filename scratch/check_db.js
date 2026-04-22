const mongoose = require('mongoose');
require('dotenv').config();

const CourseSchema = new mongoose.Schema({ course_name: String });
const SemesterSchema = new mongoose.Schema({ course_id: mongoose.Schema.Types.ObjectId, semester_name: String });

const Course = mongoose.model('Course', CourseSchema);
const Semester = mongoose.model('Semester', SemesterSchema);

async function check() {
    await mongoose.connect(process.env.MONGODB_URI);
    const courses = await Course.find();
    console.log('Courses:', JSON.stringify(courses.map(c => c.course_name)));
    for (const c of courses) {
        const sems = await Semester.find({ course_id: c._id });
        console.log(`Course: ${c.course_name}, Semesters:`, sems.map(s => s.semester_name));
    }
    await mongoose.disconnect();
}
check();
