require("dotenv").config();

const mongoose = require("mongoose");
const connectDB = require("./config/db");
const User = require("./models/User");

const linkTestUsers = async () => {
    try {
        await connectDB();

        const student = await User.findOne({
            email: "student@test.com",
            role: "student"
        });

        const parent = await User.findOne({
            email: "parent@test.com",
            role: "parent"
        });

        if (!student || !parent) {
            console.log("Student or parent account not found.");
            return;
        }

        if (student.parents.includes(parent._id)) {
            console.log("Parent is already linked!");
            return;
        }

        student.parents.addToSet(parent._id);
        await student.save();

        console.log("Parent linked to student successfully!");

    } catch (error) {
        console.log("Linking failed:", error.message);
    } finally {
        await mongoose.disconnect();
    }
};

linkTestUsers();