const jwt = require('jsonwebtoken');
require('dotenv').config();

const JWT_SECRET = process.env.JWT_SECRET;

const verifyToken = (req, res, next) => {
    const token = req.headers['authorization'];
    if (!token) return res.status(403).json({ success: false, message: 'No token provided.' });

    const bearer = token.split(' ')[1]; // Expecting "Bearer <token>"

    jwt.verify(bearer || token, JWT_SECRET, (err, decoded) => {
        if (err) return res.status(401).json({ success: false, message: 'Unauthorized.' });
        req.user = decoded;
        next();
    });
};

const isSuperAdmin = (req, res, next) => {
    if (req.user && req.user.role === 'SuperAdmin') {
        next();
    } else {
        res.status(403).json({ success: false, message: 'Requires Super Admin privileges.' });
    }
};

const isHR = (req, res, next) => {
    if (req.user && req.user.role === 'HR') {
        next();
    } else {
        res.status(403).json({ success: false, message: 'Requires HR privileges.' });
    }
};

module.exports = { verifyToken, isSuperAdmin, isHR };
