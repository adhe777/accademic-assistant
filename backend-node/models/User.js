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
    pending_id_card: { type: String }, // path to unverified id card update
    pending_full_name: { type: String }, // unverified name update request
    age: { type: Number },
    blood_group: { type: String },
    address: { type: String },
    phone_number: { type: String },
    is_active: { type: Boolean, default: false }, // Requires admin approval unless Admin
    is_restricted: { type: Boolean, default: false }, // Blocked from non-essential interactions
    classes: { type: [String], default: [] }, // Legacy/Student classes
    courses: { type: [String], default: [] }, // Teacher assigned courses (BCA, BBA, etc.)
}, { timestamps: true, id: true });

UserSchema.virtual('name').get(function() {
    return this.full_name;
});

UserSchema.set('toJSON', { virtuals: true });
UserSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('User', UserSchema);
