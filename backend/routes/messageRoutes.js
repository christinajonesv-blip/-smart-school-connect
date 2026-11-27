const express = require("express");
const router  = express.Router();

const {
    sendMessage,
    getParentMessages,
    markMessageRead,
    getAllParents
} = require("../controllers/messageController");

const { protect, authorize } = require("../middleware/authMiddleware");

// Teacher routes
router.post("/",         protect, authorize("teacher"), sendMessage);
router.get("/parents",   protect, authorize("teacher"), getAllParents);   // for dropdown

// Parent routes
router.get("/parent",       protect, authorize("parent"), getParentMessages);
router.patch("/:id/read",   protect, authorize("parent"), markMessageRead);

module.exports = router;
