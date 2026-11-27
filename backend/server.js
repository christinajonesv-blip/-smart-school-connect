const express   = require("express");
const cors      = require("cors");
const dotenv    = require("dotenv");

dotenv.config();

const connectDB = require("./config/db");

// Routes
const authRoutes     = require("./routes/authRoutes");
const homeworkRoutes = require("./routes/homeworkRoutes");
const messageRoutes  = require("./routes/messageRoutes");
const linkRoutes     = require("./routes/linkRoutes");
const aiRoutes       = require("./routes/aiRoutes");

const app = express();

// ─── CORS ─────────────────────────────────────────────────────────────────────
const allowedOrigins = (process.env.CORS_ORIGINS || "http://localhost:5173")
    .split(",")
    .map(o => o.trim());

app.use(cors({
    origin: (origin, callback) => {
        // Allow requests with no origin (mobile apps, curl, Postman)
        if (!origin || allowedOrigins.includes(origin)) {
            callback(null, true);
        } else {
            callback(new Error(`CORS: origin ${origin} not allowed`));
        }
    },
    credentials: true
}));

// ─── Body parsing ─────────────────────────────────────────────────────────────
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

// ─── Health check ─────────────────────────────────────────────────────────────
app.get("/", (req, res) => {
    res.json({
        status:  "ok",
        app:     "Smart School Connect API",
        version: "1.0.0",
        time:    new Date().toISOString()
    });
});

app.get("/api/health", (req, res) => {
    res.json({ status: "ok", uptime: process.uptime() });
});

// ─── API Routes ───────────────────────────────────────────────────────────────
app.use("/api/auth",     authRoutes);
app.use("/api/homework", homeworkRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/link",     linkRoutes);
app.use("/api/ai",       aiRoutes);

// ─── 404 handler ─────────────────────────────────────────────────────────────
app.use((req, res) => {
    res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
});

// ─── Global error handler ─────────────────────────────────────────────────────
app.use((err, req, res, _next) => {
    console.error("Unhandled error:", err.message);
    res.status(err.status || 500).json({
        message: err.message || "An unexpected error occurred."
    });
});

// ─── Start ────────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;

connectDB().then(() => {
    app.listen(PORT, () => {
        console.log(`\n🚀  Smart School Connect API running on port ${PORT}`);
        console.log(`    AI Provider: ${process.env.GEMINI_API_KEY ? "Google Gemini (live)" : "Demo mode"}`);
        console.log(`    Environment: ${process.env.NODE_ENV || "development"}\n`);
    });
});
