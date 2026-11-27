const mongoose = require("mongoose");
const Homework = require("../models/Homework");
const User     = require("../models/User");

// ─── Helper ───────────────────────────────────────────────────────────────────
const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// ─── CREATE HOMEWORK (teacher) ────────────────────────────────────────────────
const createHomework = async (req, res) => {
    try {
        const { title, description, subject, dueDate, assignedTo } = req.body;

        if (!title || !description || !subject || !dueDate) {
            return res.status(400).json({ message: "Title, description, subject and due date are required." });
        }

        if (!Array.isArray(assignedTo) || assignedTo.length === 0) {
            return res.status(400).json({ message: "Please select at least one student." });
        }

        // Validate all IDs are valid ObjectIds
        const invalidIds = assignedTo.filter(id => !isValidId(id));
        if (invalidIds.length > 0) {
            return res.status(400).json({ message: "One or more student IDs are invalid." });
        }

        // Validate due date
        const due = new Date(dueDate);
        if (isNaN(due.getTime())) {
            return res.status(400).json({ message: "Invalid due date." });
        }

        // Ensure all assignedTo are real student accounts
        const students = await User.find({
            _id:  { $in: assignedTo },
            role: "student"
        }).select("_id");

        if (students.length !== new Set(assignedTo).size) {
            return res.status(400).json({
                message: "One or more selected users are not valid students."
            });
        }

        const homework = await Homework.create({
            title:       title.trim(),
            description: description.trim(),
            subject:     subject.trim(),
            dueDate:     due,
            assignedTo,
            createdBy:   req.user._id
        });

        const populated = await homework.populate("assignedTo", "name email");

        return res.status(201).json({
            message:  "Homework assigned successfully!",
            homework: populated
        });

    } catch (error) {
        console.error("createHomework error:", error.message);
        return res.status(500).json({ message: "Failed to create homework." });
    }
};

// ─── GET TEACHER'S HOMEWORK ───────────────────────────────────────────────────
const getTeacherHomework = async (req, res) => {
    try {
        const homework = await Homework.find({ createdBy: req.user._id })
            .populate("assignedTo",  "name email")
            .populate("completedBy", "name")
            .sort({ createdAt: -1 });

        return res.status(200).json(homework);

    } catch (error) {
        console.error("getTeacherHomework error:", error.message);
        return res.status(500).json({ message: "Failed to fetch homework." });
    }
};

// ─── DELETE HOMEWORK (creator only) ──────────────────────────────────────────
const deleteHomework = async (req, res) => {
    try {
        if (!isValidId(req.params.id)) {
            return res.status(400).json({ message: "Invalid homework ID." });
        }

        const homework = await Homework.findOneAndDelete({
            _id:       req.params.id,
            createdBy: req.user._id
        });

        if (!homework) {
            return res.status(404).json({ message: "Homework not found or access denied." });
        }

        return res.status(200).json({ message: "Homework deleted successfully." });

    } catch (error) {
        console.error("deleteHomework error:", error.message);
        return res.status(500).json({ message: "Failed to delete homework." });
    }
};

// ─── GET STUDENT HOMEWORK ─────────────────────────────────────────────────────
const getStudentHomework = async (req, res) => {
    try {
        const homework = await Homework.find({ assignedTo: req.user._id })
            .populate("createdBy", "name email")
            .sort({ dueDate: 1 });

        return res.status(200).json(homework);

    } catch (error) {
        console.error("getStudentHomework error:", error.message);
        return res.status(500).json({ message: "Failed to fetch homework." });
    }
};

// ─── MARK HOMEWORK COMPLETE (student) ────────────────────────────────────────
const completeHomework = async (req, res) => {
    try {
        if (!isValidId(req.params.id)) {
            return res.status(400).json({ message: "Invalid homework ID." });
        }

        const homework = await Homework.findOne({
            _id:        req.params.id,
            assignedTo: req.user._id
        });

        if (!homework) {
            return res.status(404).json({ message: "Homework not found." });
        }

        const alreadyDone = homework.completedBy.some(
            id => id.toString() === req.user._id.toString()
        );

        if (alreadyDone) {
            return res.status(200).json({
                message:  "Homework already marked as completed.",
                homework
            });
        }

        homework.completedBy.push(req.user._id);
        await homework.save();

        return res.status(200).json({
            message:  "Homework marked as completed!",
            homework
        });

    } catch (error) {
        console.error("completeHomework error:", error.message);
        return res.status(500).json({ message: "Failed to update homework." });
    }
};

// ─── GET PARENT HOMEWORK (linked children) ────────────────────────────────────
const getParentHomework = async (req, res) => {
    try {
        // Find students linked to this parent
        const students = await User.find({
            role:    "student",
            parents: req.user._id
        }).select("_id name email");

        if (students.length === 0) {
            return res.status(200).json({ students: [], homework: [] });
        }

        const studentIds = students.map(s => s._id);

        const homework = await Homework.find({ assignedTo: { $in: studentIds } })
            .populate("createdBy",  "name")
            .populate("assignedTo", "name email")
            .sort({ dueDate: 1 });

        return res.status(200).json({ students, homework });

    } catch (error) {
        console.error("getParentHomework error:", error.message);
        return res.status(500).json({ message: "Failed to fetch children's homework." });
    }
};

// ─── GET ALL STUDENTS (teacher — for dropdown) ─────────────────────────────────
const getAllStudents = async (req, res) => {
    try {
        const students = await User.find({ role: "student" }).select("_id name email").sort({ name: 1 });
        return res.status(200).json(students);
    } catch (error) {
        console.error("getAllStudents error:", error.message);
        return res.status(500).json({ message: "Failed to fetch students." });
    }
};

module.exports = {
    createHomework,
    getTeacherHomework,
    deleteHomework,
    getStudentHomework,
    completeHomework,
    getParentHomework,
    getAllStudents
};
