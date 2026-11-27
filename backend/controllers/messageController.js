const mongoose = require("mongoose");
const Message  = require("../models/Message");
const User     = require("../models/User");

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// ─── SEND MESSAGE (teacher → parent) ─────────────────────────────────────────
const sendMessage = async (req, res) => {
    try {
        const { recipient, subject, content } = req.body;

        if (!recipient || !subject || !content) {
            return res.status(400).json({ message: "Recipient, subject and content are required." });
        }

        if (!isValidId(recipient)) {
            return res.status(400).json({ message: "Invalid recipient ID." });
        }

        if (typeof subject !== "string" || subject.trim().length < 2) {
            return res.status(400).json({ message: "Subject is too short." });
        }

        if (typeof content !== "string" || content.trim().length < 5) {
            return res.status(400).json({ message: "Message content is too short." });
        }

        const parent = await User.findOne({ _id: recipient, role: "parent" });
        if (!parent) {
            return res.status(404).json({ message: "Parent account not found." });
        }

        // Ensure the parent is linked to at least one student
        const linkedStudent = await User.findOne({
            role:    "student",
            parents: recipient
        });

        if (!linkedStudent) {
            return res.status(403).json({
                message: "This parent is not linked to any student in the system."
            });
        }

        const message = await Message.create({
            sender:    req.user._id,
            recipient,
            subject:   subject.trim(),
            content:   content.trim()
        });

        const populated = await message.populate("sender", "name email");

        return res.status(201).json({
            message: "Message sent successfully!",
            data:    populated
        });

    } catch (error) {
        console.error("sendMessage error:", error.message);
        return res.status(500).json({ message: "Failed to send message." });
    }
};

// ─── GET MESSAGES (parent inbox) ─────────────────────────────────────────────
const getParentMessages = async (req, res) => {
    try {
        const messages = await Message.find({ recipient: req.user._id })
            .populate("sender", "name email")
            .sort({ createdAt: -1 });

        return res.status(200).json(messages);

    } catch (error) {
        console.error("getParentMessages error:", error.message);
        return res.status(500).json({ message: "Failed to fetch messages." });
    }
};

// ─── MARK MESSAGE AS READ (parent) ───────────────────────────────────────────
const markMessageRead = async (req, res) => {
    try {
        if (!isValidId(req.params.id)) {
            return res.status(400).json({ message: "Invalid message ID." });
        }

        const message = await Message.findOneAndUpdate(
            { _id: req.params.id, recipient: req.user._id },
            { status: "read" },
            { new: true }
        );

        if (!message) {
            return res.status(404).json({ message: "Message not found." });
        }

        return res.status(200).json({ message: "Message marked as read.", data: message });

    } catch (error) {
        console.error("markMessageRead error:", error.message);
        return res.status(500).json({ message: "Failed to update message." });
    }
};

// ─── GET ALL PARENTS (teacher — for dropdown) ─────────────────────────────────
const getAllParents = async (req, res) => {
    try {
        const parents = await User.find({ role: "parent" }).select("_id name email").sort({ name: 1 });
        return res.status(200).json(parents);
    } catch (error) {
        console.error("getAllParents error:", error.message);
        return res.status(500).json({ message: "Failed to fetch parents." });
    }
};

module.exports = { sendMessage, getParentMessages, markMessageRead, getAllParents };
