const jwt = require('jsonwebtoken');
const User = require('../models/User');

async function authMiddleware(req, res, next) {
    const authHeader = req.header('Authorization');
    // Check Header first, then Query Param
    let token = '';
    if (authHeader) {
        token = authHeader.split(' ')[1];
    } else if (req.query.token) {
        token = req.query.token;
    }

    if (!token) return res.status(401).json({ detail: "No token or invalid format, authorization denied" });

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded; // add user payload to request

        // Restriction Check (Only for non-GET requests to allow viewing profile/logs)
        if (req.method !== 'GET') {
            const user = await User.findOne({ email: decoded.sub });
            if (user && user.is_restricted) {
                return res.status(403).json({ detail: "Your account is currently restricted. Action denied." });
            }
        }

        next();
    } catch (e) {
        res.status(400).json({ detail: "Token is not valid" });
    }
}

module.exports = authMiddleware;
