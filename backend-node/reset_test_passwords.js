const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
require('dotenv').config();

async function resetPasswords() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('Connected to MongoDB');

        const salt = await bcrypt.genSalt(10);
        const newPasswordHash = await bcrypt.hash('password123', salt);

        // Update main test accounts
        const accountsToReset = [
            'teacher@gmail.com',
            'student@gmail.com',
            'teacher1@gmail.com'
        ];

        for (const email of accountsToReset) {
            const user = await User.findOne({ email });
            if (user) {
                user.hashed_password = newPasswordHash;
                user.is_active = true;
                await user.save();
                console.log(`Reset password for ${email} to 'password123'`);
            } else {
                console.log(`User ${email} not found.`);
            }
        }

        process.exit(0);
    } catch (err) {
        console.error('Error resetting passwords:', err);
        process.exit(1);
    }
}

resetPasswords();
