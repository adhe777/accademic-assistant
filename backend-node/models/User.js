const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
    username: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    hashed_password: { type: String, required: true },
    role: { type: String, default: 'Student' }, // Admin, Teacher, Student
    full_name: { type: String },
    department: { type: String },
    roll_number: { type: String },
    year_class: { type: String },
    semester: { type: String },
    employee_id: { type: String },
    id_card: { type: String }, // path to stored id card image
    is_active: { type: Boolean, default: false }, // Requires admin approval unless Admin
    classes: { type: [String], default: [] }, // Legacy/Student classes
    courses: { type: [String], default: [] }, // Teacher assigned courses (BCA, BBA, etc.)
}, { timestamps: true, id: true });

UserSchema.virtual('name').get(function() {
    return this.full_name;
});

UserSchema.set('toJSON', { virtuals: true });
UserSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('User', UserSchema);
