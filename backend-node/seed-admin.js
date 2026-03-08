const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
require('dotenv').config();

const seedAdmin = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('Connected to MongoDB');

        const adminEmail = 'admin@example.com';
        const existingAdmin = await User.findOne({ email: adminEmail });

        if (existingAdmin) {
            console.log('Admin already exists. Updating password...');
            const salt = await bcrypt.genSalt(10);
            existingAdmin.hashed_password = await bcrypt.hash('admin123', salt);
            existingAdmin.is_active = true;
            existingAdmin.role = 'Admin';
            await existingAdmin.save();
            console.log('Admin updated successfully');
        } else {
            const salt = await bcrypt.genSalt(10);
            const hashed_password = await bcrypt.hash('admin123', salt);

            const admin = new User({
                username: 'admin',
                email: adminEmail,
                hashed_password,
                role: 'Admin',
                full_name: 'System Administrator',
                is_active: true
            });

            await admin.save();
            console.log('Admin created successfully');
        }

        process.exit(0);
    } catch (err) {
        console.error('Error seeding admin:', err);
        process.exit(1);
    }
};

seedAdmin();
