const express = require("express");
const protect = require("../middleware/auth");
const {
    upsertReview,
    getMyReview,
    createIssue,
    getMyIssues
} = require("../controllers/feedbackController");

const router = express.Router();
router.use(protect);
router.post("/reviews", upsertReview);
router.get("/reviews/mine", getMyReview);
router.post("/issues", createIssue);
router.get("/issues/mine", getMyIssues);

module.exports = router;
