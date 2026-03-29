const mongoose = require('mongoose');
const User = require('./models/User');
require('dotenv').config();

async function getCredentials() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        
        const admin = await User.findOne({ role: 'Admin', is_active: true });
        const teacher = await User.findOne({ role: 'Teacher', is_active: true });
        const student = await User.findOne({ role: 'Student', is_active: true });
        
        console.log("Admin:", admin ? admin.email : 'Not found');
        console.log("Teacher:", teacher ? teacher.email : 'Not found');
        console.log("Student:", student ? student.email : 'Not found');
        
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

getCredentials();
