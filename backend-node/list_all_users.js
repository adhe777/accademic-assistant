const mongoose = require('mongoose');
const User = require('./models/User');
require('dotenv').config();

async function listUsers() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        
        const users = await User.find({}, 'email hashed_password role full_name');
        
        console.log('--- USER LIST ---');
        users.forEach(user => {
            console.log(`ID: ${user._id}`);
            console.log(`Email: ${user.email}`);
            console.log(`Role: ${user.role}`);
            console.log(`Password (Hashed): ${user.hashed_password}`);
            console.log('------------------');
        });
        
        process.exit(0);
    } catch (err) {
        console.error('Error fetching users:', err);
        process.exit(1);
    }
}

listUsers();
