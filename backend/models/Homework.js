const mongoose = require("mongoose");

const submissionSchema = new mongoose.Schema({
    student: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    fileName: {
        type: String,
        required: true
    },
    originalName: {
        type: String,
        required: true
    },
    mimeType: {
        type: String,
        required: true
    },
    fileSize: {
        type: Number,
        required: true
    },
    note: {
        type: String,
        trim: true,
        default: ""
    },
    submittedAt: {
        type: Date,
        default: Date.now
    }
});

const homeworkSchema = new mongoose.Schema({

    title: {
        type: String,
        required: true,
        trim: true
    },

    description: {
        type: String,
        required: true
    },

    subject: {
        type: String,
        required: true
    },

    grade: {
        type: String,
        trim: true,
        default: ""
    },

    dueDate: {
        type: Date,
        required: true
    },

    assignedTo: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    }],

    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    completedBy: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
    }],

    submissions: [submissionSchema]

}, {
    timestamps: true
});

const Homework = mongoose.model("Homework", homeworkSchema);

module.exports = Homework;
