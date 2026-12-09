const mongoose = require("mongoose");
const crypto = require("crypto");

const User = require("../models/User");
const { hashPassword, comparePassword } = require("../utils/password");
const { generateAccessToken } = require("../utils/token");
const { safeUser } = require("../utils/userAccess");
const deleteUserData = require("../utils/deleteUserData");

const {
    isEmailConfigured,
    sendVerificationEmail,
    sendPasswordResetEmail
} = require("../services/emailService");

function databaseReady(res) {
    if (mongoose.connection.readyState !== 1) {
        res.status(503).json({
            success: false,
            message: "Database is not connected yet. Please try again later."
        });
        return false;
    }

    return true;
}

function validEmail(email) {
    return typeof email === "string" &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function createVerificationToken() {
    const token = crypto.randomBytes(32).toString("hex");

    return {
        token,
        hash: crypto.createHash("sha256").update(token).digest("hex"),
        expiresAt: new Date(Date.now() + 15 * 60 * 1000)
    };
}

function hashToken(token) {
    return crypto.createHash("sha256").update(token).digest("hex");
}

exports.register = async (req, res, next) => {
    try {
        const { name, username, email, password } = req.body;

        if (
            typeof name !== "string" ||
            typeof username !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string" ||
            !name.trim() || !username.trim() || !email.trim() || !password
        ) {
            return res.status(400).json({
                success: false,
                message: "All fields are required"
            });
        }

        if (name.trim().length < 2 || name.trim().length > 50) {
            return res.status(400).json({
                success: false,
                message: "Name must contain 2 to 50 characters"
            });
        }

        if (!/^[a-zA-Z0-9_]{3,25}$/.test(username.trim())) {
            return res.status(400).json({
                success: false,
                message: "Username must be 3-25 characters and contain only letters, numbers or underscores"
            });
        }

        if (!validEmail(email.trim())) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid email address"
            });
        }

        if (password.length < 8 || password.length > 128) {
            return res.status(400).json({
                success: false,
                message: "Password must contain 8 to 128 characters"
            });
        }

        if (!databaseReady(res)) return;

        if (!isEmailConfigured()) {
            return res.status(503).json({
                success: false,
                message: "Email service is not configured yet. Please try again later."
            });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const normalizedUsername = username.trim().toLowerCase();

        // If this email already has an unverified account,
        // resend verification instead of creating a duplicate.
        const existingByEmail = await User.findOne({
            email: normalizedEmail
        }).select("+emailVerificationTokenHash +emailVerificationExpiresAt");

        if (existingByEmail) {
            if (existingByEmail.isEmailVerified) {
                return res.status(409).json({
                    success: false,
                    message: "This email is already registered. Please log in."
                });
            }

            const verification = createVerificationToken();

            existingByEmail.emailVerificationTokenHash = verification.hash;
            existingByEmail.emailVerificationExpiresAt = verification.expiresAt;

            await existingByEmail.save();

            try {
                await sendVerificationEmail(
                    existingByEmail.email,
                    existingByEmail.name,
                    verification.token
                );
            } catch (emailError) {
                console.error("Verification resend failed:", emailError.message);

                return res.status(503).json({
                    success: false,
                    message: "Your account exists but the verification email could not be sent. Please try again using resend verification."
                });
            }

            return res.status(200).json({
                success: true,
                message: "This email already has an account awaiting verification. A fresh verification link has been sent.",
                requiresEmailVerification: true
            });
        }

        // A username belonging to another account is still unavailable.
        const existingUsername = await User.findOne({
            username: normalizedUsername
        });

        if (existingUsername) {
            return res.status(409).json({
                success: false,
                message: "This username is already registered. Please try another username."
            });
        }
        const hashedPassword = await hashPassword(password);
        const verification = createVerificationToken();

        const user = await User.create({
            name: name.trim(),
            username: normalizedUsername,
            email: normalizedEmail,
            password: hashedPassword,
            role: "user",
            isEmailVerified: false,
            emailVerificationTokenHash: verification.hash,
            emailVerificationExpiresAt: verification.expiresAt
        });

        try {
            await sendVerificationEmail(
                user.email,
                user.name,
                verification.token
            );
        } catch (emailError) {
            console.error("Verification email delivery failed:", emailError.message);

            return res.status(503).json({
                success: false,
                message: "Your account was created, but the verification email could not be sent. Please use the resend verification option."
            });
        }

        return res.status(201).json({
            success: true,
            message: "Account created. Check your email for the verification link.",
            requiresEmailVerification: true
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Email or username is already registered"
            });
        }

        next(error);
    }
};

exports.verifyEmail = async (req, res, next) => {
    try {
        const { token } = req.query;

        if (typeof token !== "string" || !/^[a-f0-9]{64}$/i.test(token)) {
            return res.status(400).json({
                success: false,
                message: "Invalid verification link."
            });
        }

        if (!databaseReady(res)) return;

        // Keep the token valid until its original 15-minute expiry.
        // This also permits safe repeated clicks on the same link.
        const user = await User.findOne({
            emailVerificationTokenHash: hashToken(token),
            emailVerificationExpiresAt: { $gt: new Date() }
        }).select("+emailVerificationTokenHash +emailVerificationExpiresAt");

        if (!user) {
            return res.status(400).json({
                success: false,
                message: "This verification link is invalid or expired. Please request a new one."
            });
        }

        // Generate the JWT BEFORE changing verification state.
        // A missing JWT secret must never leave an account half-verified.
        const accessToken = generateAccessToken(user._id.toString());

        if (!user.isEmailVerified) {
            user.isEmailVerified = true;

            // Intentionally retain the hashed token and expiry.
            // Repeated clicks work until the original expiry time.
            await user.save();
        }

        return res.status(200).json({
            success: true,
            message: "Email verified successfully. You are now registered and logged in!",
            accessToken,
            user: safeUser(user)
        });
    } catch (error) {
        next(error);
    }
};
exports.resendVerification = async (req, res, next) => {
    try {
        const { email } = req.body;

        if (typeof email !== "string" || !validEmail(email.trim())) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid email address"
            });
        }

        if (!databaseReady(res)) return;

        if (!isEmailConfigured()) {
            return res.status(503).json({
                success: false,
                message: "Email service is not configured yet."
            });
        }

        const user = await User.findOne({
            email: email.trim().toLowerCase()
        }).select("+emailVerificationTokenHash +emailVerificationExpiresAt");

        // Same response whether the account exists or not.
        const response = {
            success: true,
            message: "If an unverified account exists for this email, a verification link has been sent."
        };

        if (!user || user.isEmailVerified) {
            return res.status(200).json(response);
        }

        const verification = createVerificationToken();

        user.emailVerificationTokenHash = verification.hash;
        user.emailVerificationExpiresAt = verification.expiresAt;

        await user.save();

        try {
            await sendVerificationEmail(
                user.email,
                user.name,
                verification.token
            );
        } catch (emailError) {
            console.error("Resend verification email failed:", emailError.message);

            return res.status(503).json({
                success: false,
                message: "Could not send verification email. Please try again later."
            });
        }

        return res.status(200).json(response);
    } catch (error) {
        next(error);
    }
};

exports.login = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required"
            });
        }

        if (!validEmail(email.trim())) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid email address"
            });
        }

        if (!databaseReady(res)) return;

        const user = await User.findOne({
            email: email.trim().toLowerCase()
        }).select("+password");

        if (!user || !(await comparePassword(password, user.password))) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        if (!user.isEmailVerified) {
            return res.status(403).json({
                success: false,
                message: "Please verify your email before logging in.",
                requiresEmailVerification: true
            });
        }

        const accessToken = generateAccessToken(user._id.toString());

        return res.status(200).json({
            success: true,
            message: "Login successful",
            accessToken,
            user: safeUser(user)
        });
    } catch (error) {
        next(error);
    }
};

exports.logout = (req, res) => {
    res.status(200).json({
        success: true,
        message: "Logged out. Remove the access token from the client."
    });
};

exports.getMe = (req, res) => {
    res.status(200).json({
        success: true,
        user: safeUser(req.user)
    });
};

exports.deleteMyAccount = async (req, res, next) => {
    try {
        const { password } = req.body;
        if (typeof password !== "string" || !password) {
            return res.status(400).json({
                success: false,
                message: "Enter your password to delete your account."
            });
        }

        const user = await User.findById(req.user._id).select("+password");
        if (!user || !(await comparePassword(password, user.password))) {
            return res.status(401).json({
                success: false,
                message: "The password you entered is incorrect."
            });
        }

        await deleteUserData(user._id);
        return res.status(200).json({
            success: true,
            message: "Your CodeAtlas account and associated data have been deleted."
        });
    } catch (error) {
        return next(error);
    }
};

exports.forgotPassword = async (req, res, next) => {
    try {
        const { email } = req.body || {};

        if (typeof email !== "string" || !validEmail(email.trim())) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid email address"
            });
        }

        if (!databaseReady(res)) return;

        if (!isEmailConfigured()) {
            return res.status(503).json({
                success: false,
                message: "Email service is not configured yet. Please try again later."
            });
        }

        const genericResponse = {
            success: true,
            message: "If an account exists for this email, a password reset link has been sent."
        };

        const user = await User.findOne({
            email: email.trim().toLowerCase()
        }).select("+passwordResetTokenHash +passwordResetExpiresAt");

        if (!user || !user.isEmailVerified) {
            return res.status(200).json(genericResponse);
        }

        const resetToken = createVerificationToken();
        user.passwordResetTokenHash = resetToken.hash;
        user.passwordResetExpiresAt = resetToken.expiresAt;
        await user.save();

        try {
            await sendPasswordResetEmail(
                user.email,
                user.name,
                resetToken.token
            );
        } catch (emailError) {
            console.error("Password reset email failed:", emailError.message);

            return res.status(503).json({
                success: false,
                message: "Could not send password reset email. Please try again later."
            });
        }

        return res.status(200).json(genericResponse);
    } catch (error) {
        next(error);
    }
};

exports.resetPassword = async (req, res, next) => {
    try {
        const token = req.params.token || req.body?.token;
        const { password } = req.body || {};

        if (typeof token !== "string" || !/^[a-f0-9]{64}$/i.test(token)) {
            return res.status(400).json({
                success: false,
                message: "Invalid or malformed password reset link."
            });
        }

        if (typeof password !== "string" || password.length < 8 || password.length > 128) {
            return res.status(400).json({
                success: false,
                message: "Password must contain 8 to 128 characters"
            });
        }

        if (!databaseReady(res)) return;

        const resetQuery = {
            passwordResetTokenHash: hashToken(token),
            passwordResetExpiresAt: { $gt: new Date() },
            isEmailVerified: true
        };
        const matchingUser = await User.findOne(resetQuery).select("_id");

        if (!matchingUser) {
            return res.status(400).json({
                success: false,
                message: "This password reset link is invalid or expired. Please request a new one."
            });
        }

        const passwordHash = await hashPassword(password);
        const user = await User.findOneAndUpdate(resetQuery, {
            $set: {
                password: passwordHash,
                passwordResetTokenHash: null,
                passwordResetExpiresAt: null
            }
        });

        if (!user) {
            return res.status(400).json({
                success: false,
                message: "This password reset link is invalid or expired. Please request a new one."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Password reset successful. You can now log in with your new password."
        });
    } catch (error) {
        next(error);
    }
};

exports.changePassword = async (req, res, next) => {
    try {
        const { currentPassword, newPassword } = req.body || {};

        if (
            typeof currentPassword !== "string" ||
            !currentPassword ||
            currentPassword.length > 128 ||
            typeof newPassword !== "string" ||
            newPassword.length < 8 ||
            newPassword.length > 128
        ) {
            return res.status(400).json({
                success: false,
                message: "Enter your current password and a new password of 8 to 128 characters."
            });
        }

        if (!databaseReady(res)) return;

        const user = await User.findById(req.user._id).select("+password");
        if (!user || !user.isEmailVerified) {
            return res.status(401).json({
                success: false,
                message: "A verified account is required to change your password."
            });
        }

        if (!(await comparePassword(currentPassword, user.password))) {
            return res.status(401).json({
                success: false,
                message: "Your current password is incorrect."
            });
        }

        if (await comparePassword(newPassword, user.password)) {
            return res.status(400).json({
                success: false,
                message: "Your new password must be different from your current password."
            });
        }

        user.password = await hashPassword(newPassword);
        user.passwordResetTokenHash = null;
        user.passwordResetExpiresAt = null;
        await user.save();

        return res.status(200).json({
            success: true,
            message: "Password changed successfully."
        });
    } catch (error) {
        next(error);
    }
};


