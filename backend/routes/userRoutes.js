const express = require("express");
const router = express.Router();

const { getStudents, getParents } = require("../controllers/userController");
const { protect, authorize } = require("../middleware/authMiddleware");

router.get("/students", protect, authorize("teacher"), getStudents);
router.get("/parents", protect, authorize("teacher"), getParents);

module.exports = router;
