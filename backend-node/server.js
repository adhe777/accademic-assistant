const express = require('express');
const http = require('http');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();
const httpServer = http.createServer(app);

// ─── Socket.IO Setup ──────────────────────────────────────────────────────────
const { Server } = require('socket.io');
const io = new Server(httpServer, {
    cors: { origin: '*', methods: ['GET', 'POST'] }
});

// JWT socket auth middleware
const jwt = require('jsonwebtoken');
io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('Authentication required'));
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        socket.user = decoded;
        next();
    } catch (err) {
        next(new Error('Invalid token'));
    }
});

io.on('connection', (socket) => {
    // Join a room based on role for targeted notifications
    if (socket.user?.role) {
        socket.join(socket.user.role.toLowerCase());
        socket.join(socket.user.sub); // personal room by email
    }
    socket.on('disconnect', () => {});
});

// Export io so routes can emit events
app.set('io', io);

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
app.use('/api/management', require('./routes/management'));
app.use('/api/hod', require('./routes/hod'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/announcements', require('./routes/announcements'));
app.use('/api/assignments', require('./routes/assignments'));

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        db: dbConnected ? 'connected' : 'disconnected',
        timestamp: new Date().toISOString()
    });
});

const PORT = process.env.PORT || 5000;
httpServer.listen(PORT, () => {
    console.log(`Node.js Server is running on port: ${PORT}`);
    console.log(`WebSocket (Socket.IO) is active on port: ${PORT}`);
});
