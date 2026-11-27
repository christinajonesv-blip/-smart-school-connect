const jwt  = require("jsonwebtoken");
const User = require("../models/User");

const ALLOWED_ROLES = ["student", "teacher", "parent"];

// ─── Verify JWT and load user ─────────────────────────────────────────────────
const protect = async (req, res, next) => {
    try {
        let token;

        if (
            req.headers.authorization &&
            req.headers.authorization.startsWith("Bearer ")
        ) {
            token = req.headers.authorization.split(" ")[1];
        }

        if (!token) {
            return res.status(401).json({ message: "Not authorized. Please login." });
        }

        let decoded;
        try {
            decoded = jwt.verify(token, process.env.JWT_SECRET);
        } catch (err) {
            const msg = err.name === "TokenExpiredError"
                ? "Session expired. Please login again."
                : "Invalid token. Please login again.";
            return res.status(401).json({ message: msg });
        }

        const user = await User.findById(decoded.id).select("-password");

        if (!user) {
            return res.status(401).json({ message: "User account not found." });
        }

        req.user = user;
        next();

    } catch (error) {
        console.error("Auth middleware error:", error.message);
        return res.status(500).json({ message: "Authentication error." });
    }
};

// ─── Role-based access ────────────────────────────────────────────────────────
const authorize = (...roles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ message: "Not authenticated." });
        }

        if (!roles.includes(req.user.role)) {
            return res.status(403).json({
                message: `Access denied. This action requires role: ${roles.join(" or ")}.`
            });
        }

        next();
    };
};

// ─── Validate ObjectId param ─────────────────────────────────────────────────
const validateObjectId = (paramName) => {
    return (req, res, next) => {
        const id = req.params[paramName];
        if (!id || !/^[a-f\d]{24}$/i.test(id)) {
            return res.status(400).json({
                message: `Invalid ${paramName}: must be a 24-character MongoDB ObjectId.`
            });
        }
        next();
    };
};

module.exports = { protect, authorize, validateObjectId, ALLOWED_ROLES };
