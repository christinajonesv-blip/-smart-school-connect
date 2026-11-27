const mongoose = require("mongoose");

const connectDB = async () => {
    if (!process.env.MONGO_URI) {
        console.error("❌  MONGO_URI is not set in .env");
        process.exit(1);
    }

    try {
        const conn = await mongoose.connect(process.env.MONGO_URI, {
            serverSelectionTimeoutMS: 10000,
            socketTimeoutMS:          45000
        });

        console.log(`✅  MongoDB connected: ${conn.connection.host}`);

        mongoose.connection.on("disconnected", () =>
            console.warn("⚠️   MongoDB disconnected.")
        );

        mongoose.connection.on("error", (err) =>
            console.error("❌  MongoDB error:", err.message)
        );

    } catch (error) {
        console.error("❌  MongoDB connection failed:", error.message);
        process.exit(1);
    }
};

module.exports = connectDB;
