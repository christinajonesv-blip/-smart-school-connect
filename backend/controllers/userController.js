const User = require("../models/User");

// GET ALL STUDENTS (Teacher only)
const getStudents = async (req, res) => {
    try {
        const students = await User.find({ role: "student" })
            .select("_id name email grade parents")
            .populate("parents", "_id name email")
            .sort({ name: 1 });

        res.status(200).json(students);
    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch students",
            error: error.message
        });
    }
};

// GET ALL PARENTS WITH LINKED STUDENTS (Teacher only)
const getParents = async (req, res) => {
    try {
        const [parents, students] = await Promise.all([
            User.find({ role: "parent" })
                .select("_id name email grade")
                .sort({ name: 1 })
                .lean(),
            User.find({ role: "student" })
                .select("_id name email grade parents")
                .lean()
        ]);

        const parentStudentMap = new Map();
        for (const student of students) {
            for (const parentId of student.parents || []) {
                const key = String(parentId);
                if (!parentStudentMap.has(key)) {
                    parentStudentMap.set(key, []);
                }
                parentStudentMap.get(key).push({
                    _id: student._id,
                    name: student.name,
                    email: student.email,
                    grade: student.grade || ""
                });
            }
        }

        const enrichedParents = parents.map((parent) => ({
            ...parent,
            linkedStudents: parentStudentMap.get(String(parent._id)) || []
        }));

        res.status(200).json(enrichedParents);
    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch parents",
            error: error.message
        });
    }
};

module.exports = {
    getStudents,
    getParents
};
