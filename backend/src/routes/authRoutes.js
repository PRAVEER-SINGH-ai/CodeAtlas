const express = require("express");
const router = express.Router();

const {
    googleLogin,
    logout,
    getMe,
    deleteMyAccount
} = require("../controllers/authController");

const protect = require("../middleware/auth");

router.post("/google", googleLogin);
router.post("/logout", logout);
router.get("/me", protect, getMe);
router.delete("/account", protect, deleteMyAccount);

module.exports = router;
