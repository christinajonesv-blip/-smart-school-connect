const express = require("express");
const router  = express.Router();

const { linkParentToStudent, getStudentLinks } = require("../controllers/linkController");
const { protect, authorize } = require("../middleware/authMiddleware");

// Teacher only — link management
router.post("/",                   protect, authorize("teacher"), linkParentToStudent);
router.get("/student/:studentId",  protect, authorize("teacher"), getStudentLinks);

module.exports = router;
