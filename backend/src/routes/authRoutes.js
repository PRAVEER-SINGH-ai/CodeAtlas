const express = require("express");
const router = express.Router();

const {
    register,
    login,
    logout,
    getMe,
    verifyEmail,
    resendVerification,
    forgotPassword,
    resetPassword,
    changePassword,
    deleteMyAccount
} = require("../controllers/authController");

const protect = require("../middleware/auth");

router.post("/register", register);
router.get("/verify-email", verifyEmail);
router.post("/resend-verification", resendVerification);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password/:token", resetPassword);
router.post("/change-password", protect, changePassword);
router.post("/login", login);
router.post("/logout", logout);
router.get("/me", protect, getMe);
router.delete("/account", protect, deleteMyAccount);

module.exports = router;
