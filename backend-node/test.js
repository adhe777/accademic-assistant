const mongoose = require('mongoose');
const Subject = require('./models/Subject');
const Course = require('./models/Course');
const Semester = require('./models/Semester');
const User = require('./models/User');

require('dotenv').config();

async function check() {
    await mongoose.connect(process.env.MONGODB_URI);
    
    try {
        const adminEmail = 'teacher@gmail.com'; // using teacher
        const user = await User.findOne({ email: adminEmail });
        
        if (!user) {
            console.log("No teacher found to run tests.");
            process.exit(0);
        }

        const course = await Course.findOne({ course_name: 'BCA' });
        const sem = await Semester.findOne({ course_id: course._id });

        const name = "Test React Subject";
        console.log(`Payload: name=${name}, course_id=${course._id}, semester_id=${sem._id}`);

        let subject = new Subject({ name, course_id: course._id, semester_id: sem._id, created_by: user.email });
        await subject.save();
        
        console.log("Created successfully!");
        
        // Cleanup
        await Subject.findByIdAndDelete(subject._id);

    } catch (e) {
        console.error("Error creating subject:", e.message, e);
    }
    
    process.exit(0);
}

check();
