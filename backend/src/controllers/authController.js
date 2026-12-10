const mongoose = require("mongoose");

const User = require("../models/User");
const { generateAccessToken } = require("../utils/token");
const { safeUser } = require("../utils/userAccess");
const deleteUserData = require("../utils/deleteUserData");
const {
    isGoogleAuthConfigured,
    verifyGoogleCredential
} = require("../services/googleAuthService");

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

function validUsername(username) {
    return typeof username === "string" &&
        /^[a-zA-Z0-9_]{3,25}$/.test(username.trim());
}

function createSession(res, user) {
    const accessToken = generateAccessToken(user._id.toString());

    return res.status(200).json({
        success: true,
        message: "Google sign-in successful.",
        accessToken,
        user: safeUser(user)
    });
}

exports.googleLogin = async (req, res, next) => {
    try {
        if (!isGoogleAuthConfigured()) {
            return res.status(503).json({
                success: false,
                message: "Google sign-in is not configured yet."
            });
        }

        const { credential, username } = req.body || {};
        if (
            typeof credential !== "string" ||
            credential.length === 0 ||
            credential.length > 8192
        ) {
            return res.status(400).json({
                success: false,
                message: "A valid Google credential is required."
            });
        }

        if (!databaseReady(res)) return;

        let identity;
        try {
            identity = await verifyGoogleCredential(credential);
        } catch {
            return res.status(401).json({
                success: false,
                message: "Google sign-in could not be verified. Please try again."
            });
        }

        let user = await User.findOne({ googleId: identity.googleId })
            .select("+googleId");

        if (!user) {
            user = await User.findOne({ email: identity.email })
                .select("+googleId");
        }

        if (user) {
            if (user.googleId && user.googleId !== identity.googleId) {
                return res.status(409).json({
                    success: false,
                    message: "This account is linked to a different Google account."
                });
            }

            let userChanged = false;
            if (user.email !== identity.email) {
                const emailOwner = await User.findOne({
                    email: identity.email
                }).select("_id");

                if (emailOwner && !emailOwner._id.equals(user._id)) {
                    return res.status(409).json({
                        success: false,
                        message: "This Google email is already linked to another CodeAtlas account."
                    });
                }

                user.email = identity.email;
                userChanged = true;
            }

            if (!user.googleId || !user.isEmailVerified) {
                user.googleId = identity.googleId;
                user.isEmailVerified = true;
                userChanged = true;
            }

            if (userChanged) {
                await user.save();
            }

            return createSession(res, user);
        }

        if (!validUsername(username)) {
            return res.status(400).json({
                success: false,
                requiresUsername: true,
                message: "Choose a username with 3 to 25 letters, numbers, or underscores."
            });
        }

        const normalizedUsername = username.trim().toLowerCase();
        const existingUsername = await User.findOne({
            username: normalizedUsername
        }).select("_id");

        if (existingUsername) {
            return res.status(409).json({
                success: false,
                requiresUsername: true,
                message: "That username is already taken. Please choose another."
            });
        }

        const userName = identity.name.trim().slice(0, 50) || "Google User";
        const newUser = new User({
            name: userName,
            username: normalizedUsername,
            email: identity.email,
            googleId: identity.googleId,
            role: "user",
            isEmailVerified: true
        });
        const accessToken = generateAccessToken(newUser._id.toString());
        await newUser.save();

        return res.status(201).json({
            success: true,
            message: "Google account created successfully.",
            accessToken,
            user: safeUser(newUser)
        });
    } catch (error) {
        if (error.code === 11000) {
            const duplicateUsername = error.keyPattern &&
                error.keyPattern.username;

            return res.status(409).json({
                success: false,
                ...(duplicateUsername ? { requiresUsername: true } : {}),
                message: duplicateUsername
                    ? "That username is already taken. Please choose another."
                    : "This Google account could not be linked to a CodeAtlas account."
            });
        }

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
        const { credential } = req.body || {};
        if (typeof credential !== "string" || !credential) {
            return res.status(400).json({
                success: false,
                message: "Confirm your identity with Google to delete your account."
            });
        }

        let identity;
        try {
            identity = await verifyGoogleCredential(credential);
        } catch {
            return res.status(401).json({
                success: false,
                message: "Google reauthentication failed. Please try again."
            });
        }

        const user = await User.findById(req.user._id).select("+googleId");
        if (
            !user ||
            !user.googleId ||
            user.googleId !== identity.googleId ||
            user.email !== identity.email
        ) {
            return res.status(401).json({
                success: false,
                message: "The Google account does not match your CodeAtlas account."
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
