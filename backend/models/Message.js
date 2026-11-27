const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema({

    sender: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    recipient: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    subject: {
        type: String,
        required: true,
        trim: true
    },

    content: {
        type: String,
        required: true
    },

    status: {
        type: String,
        enum: ["sent", "read"],
        default: "sent"
    },

    recipientRole: {
        type: String,
        enum: ["parent", "student"],
        default: "parent"
    },

    recipientGroup: {
        type: String,
        trim: true,
        default: ""
    },

    batchId: {
        type: String,
        trim: true,
        default: ""
    }

}, {
    timestamps: true
});

const Message = mongoose.model("Message", messageSchema);

module.exports = Message;