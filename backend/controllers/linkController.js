const mongoose = require("mongoose");
const User     = require("../models/User");

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// ─── LINK PARENT TO STUDENT (teacher) ────────────────────────────────────────
const linkParentToStudent = async (req, res) => {
    try {
        const { studentId, parentId } = req.body;

        if (!studentId || !parentId) {
            return res.status(400).json({ message: "Student ID and Parent ID are required." });
        }

        if (!isValidId(studentId) || !isValidId(parentId)) {
            return res.status(400).json({ message: "One or more IDs are invalid." });
        }

        if (studentId === parentId) {
            return res.status(400).json({ message: "Student and parent cannot be the same user." });
        }

        const [student, parent] = await Promise.all([
            User.findOne({ _id: studentId, role: "student" }),
            User.findOne({ _id: parentId,  role: "parent"  })
        ]);

        if (!student) {
            return res.status(404).json({ message: "Student account not found." });
        }

        if (!parent) {
            return res.status(404).json({ message: "Parent account not found." });
        }

        const alreadyLinked = student.parents.some(
            id => id.toString() === parentId
        );

        if (alreadyLinked) {
            return res.status(400).json({ message: "This parent is already linked to the student." });
        }

        student.parents.push(parentId);
        await student.save();

        return res.status(200).json({
            message: `${parent.name} linked to ${student.name} successfully!`
        });

    } catch (error) {
        console.error("linkParentToStudent error:", error.message);
        return res.status(500).json({ message: "Failed to link parent and student." });
    }
};

// ─── GET LINKS FOR A STUDENT ──────────────────────────────────────────────────
const getStudentLinks = async (req, res) => {
    try {
        const { studentId } = req.params;

        if (!isValidId(studentId)) {
            return res.status(400).json({ message: "Invalid student ID." });
        }

        const student = await User.findOne({ _id: studentId, role: "student" })
            .populate("parents", "name email");

        if (!student) {
            return res.status(404).json({ message: "Student not found." });
        }

        return res.status(200).json({ student: student.name, parents: student.parents });

    } catch (error) {
        console.error("getStudentLinks error:", error.message);
        return res.status(500).json({ message: "Failed to retrieve links." });
    }
};

module.exports = { linkParentToStudent, getStudentLinks };
