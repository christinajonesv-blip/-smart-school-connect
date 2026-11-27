const User   = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt    = require("jsonwebtoken");

const { ALLOWED_ROLES } = require("../middleware/authMiddleware");

// ─── Helper ───────────────────────────────────────────────────────────────────
const isValidEmail = (email) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

const signToken = (user) =>
    jwt.sign(
        { id: user._id, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: "1d" }
    );

const safeUser = (user) => ({
    id:    user._id,
    name:  user.name,
    email: user.email,
    role:  user.role
});

// ─── REGISTER ─────────────────────────────────────────────────────────────────
const registerUser = async (req, res) => {
    try {
        const { name, email, password, role } = req.body;

        // Validation
        if (!name || !email || !password || !role) {
            return res.status(400).json({ message: "All fields are required." });
        }

        if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 60) {
            return res.status(400).json({ message: "Name must be between 2 and 60 characters." });
        }

        if (!isValidEmail(email)) {
            return res.status(400).json({ message: "Please provide a valid email address." });
        }

        if (typeof password !== "string" || password.length < 6) {
            return res.status(400).json({ message: "Password must be at least 6 characters." });
        }

        // Block unauthorized role values
        if (!ALLOWED_ROLES.includes(role)) {
            return res.status(400).json({
                message: `Invalid role. Allowed roles: ${ALLOWED_ROLES.join(", ")}.`
            });
        }

        const existingUser = await User.findOne({ email: email.trim().toLowerCase() });
        if (existingUser) {
            return res.status(409).json({ message: "An account with this email already exists." });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const user = await User.create({
            name:     name.trim(),
            email:    email.trim().toLowerCase(),
            password: hashedPassword,
            role
        });

        return res.status(201).json({
            message: "Registration successful! You can now log in.",
            user:    safeUser(user)
        });

    } catch (error) {
        console.error("Register error:", error.message);
        return res.status(500).json({ message: "Registration failed. Please try again." });
    }
};

// ─── LOGIN ────────────────────────────────────────────────────────────────────
const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ message: "Email and password are required." });
        }

        const user = await User.findOne({ email: email.trim().toLowerCase() });

        // Use same message for not found / wrong password (security)
        if (!user) {
            return res.status(401).json({ message: "Invalid email or password." });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ message: "Invalid email or password." });
        }

        const token = signToken(user);

        return res.status(200).json({
            message: "Login successful!",
            token,
            user:    safeUser(user)
        });

    } catch (error) {
        console.error("Login error:", error.message);
        return res.status(500).json({ message: "Login failed. Please try again." });
    }
};

// ─── GET ME (token introspect) ────────────────────────────────────────────────
const getMe = async (req, res) => {
    return res.status(200).json({ user: safeUser(req.user) });
};

module.exports = { registerUser, loginUser, getMe };
