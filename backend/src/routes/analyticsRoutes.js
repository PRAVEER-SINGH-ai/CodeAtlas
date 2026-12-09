const express = require("express");
const router = express.Router();

const protect = require("../middleware/auth");

const {
    getOverview,
    getHistory,
    getContestHistory,
    getLeetCodeGoals,
    createLeetCodeGoal,
    deleteLeetCodeGoal,
    getStudyLists,
    createStudyList,
    addStudyListItem,
    toggleStudyListItem,
    deleteStudyList
} = require("../controllers/analyticsController");

router.use(protect);

router.get("/overview", getOverview);
router.get("/history/:accountId", getHistory);
router.get("/contest-history/:accountId", getContestHistory);
router.get("/leetcode-goals/:accountId", getLeetCodeGoals);
router.post("/leetcode-goals/:accountId", createLeetCodeGoal);
router.delete("/leetcode-goals/:goalId", deleteLeetCodeGoal);
router.get("/study-lists/:accountId", getStudyLists);
router.post("/study-lists/:accountId", createStudyList);
router.post("/study-lists/:listId/items", addStudyListItem);
router.patch("/study-lists/:listId/items/:itemId", toggleStudyListItem);
router.delete("/study-lists/:listId", deleteStudyList);

module.exports = router;
