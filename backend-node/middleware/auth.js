const jwt = require('jsonwebtoken');

function authMiddleware(req, res, next) {
    const authHeader = req.header('Authorization');
    if (!authHeader) return res.status(401).json({ detail: "No token, authorization denied" });

    // Assuming Bearer token format
    const token = authHeader.split(' ')[1];

    if (!token) return res.status(401).json({ detail: "Token format invalid" });

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded; // add user payload to request
        next();
    } catch (e) {
        res.status(400).json({ detail: "Token is not valid" });
    }
}

module.exports = authMiddleware;
