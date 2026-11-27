const express = require("express");
const router  = express.Router();

const { protect, authorize } = require("../middleware/authMiddleware");
const {
    rewriteMessage,
    summarizeHomework,
    improveAnnouncement,
    chatWithAI
} = require("../controllers/aiController");

// Writing assistant — teacher only
router.post("/rewrite",      protect, authorize("teacher"), rewriteMessage);
router.post("/summarize",    protect, authorize("teacher"), summarizeHomework);
router.post("/announcement", protect, authorize("teacher"), improveAnnouncement);

// AI Chat — all authenticated roles
router.post("/chat", protect, chatWithAI);

module.exports = router;
