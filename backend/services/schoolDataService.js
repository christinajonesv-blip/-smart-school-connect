const Homework = require("../models/Homework");
const Message = require("../models/Message");
const User = require("../models/User");

/**
 * Fetches school records strictly scoped to the authenticated user's role and links.
 * Never exposes another student's or unlinked parent's records.
 */
const getAuthorizedSchoolData = async (user) => {
    if (!user || !user._id || !user.role) {
        return { students: [], homework: [], messages: [] };
    }

    if (user.role === "student") {
        const [homework, messages] = await Promise.all([
            Homework.find({ assignedTo: user._id })
                .populate("createdBy", "name email")
                .sort({ dueDate: 1 })
                .lean(),
            Message.find({ recipient: user._id })
                .populate("sender", "name email")
                .sort({ createdAt: -1 })
                .lean(),
        ]);

        return {
            students: [{ _id: user._id, name: user.name, email: user.email, grade: user.grade || "" }],
            homework,
            messages,
        };
    }

    if (user.role === "parent") {
        const students = await User.find({
            role: "student",
            parents: user._id,
        })
            .select("_id name email grade")
            .lean();

        const studentIds = students.map((s) => s._id);

        const [homework, messages] = await Promise.all([
            studentIds.length > 0
                ? Homework.find({ assignedTo: { $in: studentIds } })
                    .populate("createdBy", "name email")
                    .populate("assignedTo", "name email grade")
                    .sort({ dueDate: 1 })
                    .lean()
                : Promise.resolve([]),
            Message.find({ recipient: user._id })
                .populate("sender", "name email")
                .sort({ createdAt: -1 })
                .lean(),
        ]);

        return { students, homework, messages };
    }

    if (user.role === "teacher") {
        const [homework, messages, students] = await Promise.all([
            Homework.find({ createdBy: user._id })
                .populate("assignedTo", "name email grade")
                .sort({ dueDate: 1 })
                .lean(),
            Message.find({ sender: user._id })
                .populate("recipient", "name email role")
                .sort({ createdAt: -1 })
                .lean(),
            User.find({ role: "student" })
                .select("_id name email grade parents")
                .lean(),
        ]);

        return { students, homework, messages };
    }

    return { students: [], homework: [], messages: [] };
};

module.exports = {
    getAuthorizedSchoolData,
};
