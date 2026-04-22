const mongoose = require('mongoose');
require('dotenv').config();

const User = require('../models/User');
const Course = require('../models/Course');

async function checkMatching() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        
        const student = await User.findOne({ email: 'student@gmail.com' });
        console.log(`Student Department: "${student ? student.department : 'NOT FOUND'}"`);

        const courses = await Course.find({});
        console.log("Available Courses in DB:");
        courses.forEach(c => console.log(` - "${c.course_name}" (ID: ${c._id})`));

        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}
checkMatching();
