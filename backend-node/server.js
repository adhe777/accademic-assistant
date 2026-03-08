const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
    next();
});
app.use('/uploads', express.static('uploads')); // Static folder for files

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI)
    .then(() => console.log('MongoDB connection established successfully'))
    .catch(err => console.log('MongoDB connection error: ', err));

// Routes Configuration (Placeholders)
app.use('/auth', require('./routes/auth'));
app.use('/api', require('./routes/content'));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Node.js Server is running on port: ${PORT}`);
});
