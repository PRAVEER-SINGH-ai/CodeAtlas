const express = require("express");
const protect = require("../middleware/auth");
const adminOnly = require("../middleware/adminOnly");
const {
    getOverview,
    getReviews,
    getIssues,
    updateIssue,
    deleteUser
} = require("../controllers/adminController");

const router = express.Router();
router.use(protect, adminOnly);
router.get("/overview", getOverview);
router.delete("/users/:id", deleteUser);
router.get("/reviews", getReviews);
router.get("/issues", getIssues);
router.patch("/issues/:id", updateIssue);

module.exports = router;
