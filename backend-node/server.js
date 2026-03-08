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
app.use('/uploads', express.static('uploads'));

// ─── Mongoose connection options ──────────────────────────────────────────────
// serverSelectionTimeoutMS: fail fast so we know quickly if Atlas is unreachable
// keepAlive & keepAliveInitialDelay: keep long-lived connections stable
const mongooseOptions = {
    serverSelectionTimeoutMS: 10000,
    socketTimeoutMS: 45000,
};

let dbConnected = false;

function connectWithRetry() {
    console.log('Attempting to connect to MongoDB Atlas...');
    mongoose.connect(process.env.MONGODB_URI, mongooseOptions)
        .then(() => {
            dbConnected = true;
            console.log('MongoDB connection established successfully');
        })
        .catch(err => {
            dbConnected = false;
            console.error('MongoDB connection error:', err.message);
            console.log('Retrying MongoDB connection in 15 seconds...');
            setTimeout(connectWithRetry, 15000); // Retry every 15 seconds
        });
}

// Handle disconnections gracefully
mongoose.connection.on('disconnected', () => {
    dbConnected = false;
    console.warn('MongoDB disconnected. Will retry automatically...');
    setTimeout(connectWithRetry, 15000);
});

mongoose.connection.on('reconnected', () => {
    dbConnected = true;
    console.log('MongoDB reconnected successfully.');
});

// Start connection (non-blocking — server stays alive regardless)
connectWithRetry();

// Routes
app.use('/auth', require('./routes/auth'));
app.use('/api', require('./routes/content'));

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        db: dbConnected ? 'connected' : 'disconnected',
        timestamp: new Date().toISOString()
    });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Node.js Server is running on port: ${PORT}`);
});
