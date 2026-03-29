const mongoose = require('mongoose');
const Course = require('./models/Course');
const Semester = require('./models/Semester');
require('dotenv').config();

async function check() {
    await mongoose.connect(process.env.MONGODB_URI);
    
    const courses = await Course.find();
    console.log("COURSES FOUND:", courses.map(c => ({ id: c._id, name: c.course_name })));
    
    const semesters = await Semester.find();
    console.log("SEMESTERS FOUND:", semesters.map(s => ({ id: s._id, name: s.semester_name, course: s.course_id })));
    
    process.exit(0);
}

check();
