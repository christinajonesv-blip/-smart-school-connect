const express = require("express");
const router  = express.Router();

const {
    createHomework,
    getTeacherHomework,
    deleteHomework,
    getStudentHomework,
    completeHomework,
    getParentHomework,
    getAllStudents
} = require("../controllers/homeworkController");

const { protect, authorize } = require("../middleware/authMiddleware");

// Teacher routes
router.get("/teacher",    protect, authorize("teacher"), getTeacherHomework);
router.post("/",          protect, authorize("teacher"), createHomework);
router.delete("/:id",     protect, authorize("teacher"), deleteHomework);
router.get("/students",   protect, authorize("teacher"), getAllStudents);   // for dropdown

// Student routes
router.get("/student",       protect, authorize("student"), getStudentHomework);
router.patch("/:id/complete",protect, authorize("student"), completeHomework);

// Parent routes
router.get("/parent", protect, authorize("parent"), getParentHomework);

module.exports = router;
