const express = require("express");
const protect = require("../middleware/auth");
const {
    getMyProfile,
    updateMyProfile,
    searchUsers,
    getConnections,
    getProfileConnections,
    getProfile,
    followUser,
    unfollowUser
} = require("../controllers/usersController");

const router = express.Router();
router.use(protect);

router.get("/me", getMyProfile);
router.patch("/me/profile", updateMyProfile);
router.get("/search", searchUsers);
router.get("/followers", getConnections("followers"));
router.get("/following", getConnections("following"));
router.get("/:username/followers", getProfileConnections("followers"));
router.get("/:username/following", getProfileConnections("following"));
router.post("/:id/follow", followUser);
router.delete("/:id/follow", unfollowUser);
router.get("/:username", getProfile);

module.exports = router;