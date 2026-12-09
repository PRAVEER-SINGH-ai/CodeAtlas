const mongoose = require("mongoose");
const Follow = require("../models/Follow");
const PlatformAccount = require("../models/PlatformAccount");
const User = require("../models/User");

const connectionLimit = 30;
const publicStatKeys = [
    "rating",
    "maxRating",
    "globalRank",
    "countryRank",
    "problemsSolved",
    "easyProblemsSolved",
    "mediumProblemsSolved",
    "hardProblemsSolved",
    "contestsParticipated",
    "accuracy"
];

function publicProfile(user) {
    return {
        _id: user._id,
        name: user.name,
        username: user.username,
        about: user.about || "",
        createdAt: user.createdAt
    };
}

function pageInfo(query) {
    const pageRaw = query.page === undefined ? "1" : String(query.page);
    if (!/^[1-9]\d*$/.test(pageRaw)) return null;
    return {
        page: Math.min(Number(pageRaw), 1000000),
        limit: connectionLimit
    };
}

function publicStats(stats = {}) {
    return publicStatKeys.reduce((result, key) => {
        const value = stats[key];
        if (typeof value === "number" && Number.isFinite(value)) result[key] = value;
        return result;
    }, {});
}

exports.getMyProfile = async (req, res, next) => {
    try {
        const [user, followersCount, followingCount] = await Promise.all([
            User.findById(req.user._id)
                .select("_id name username email about isEmailVerified createdAt")
                .lean(),
            Follow.countDocuments({ following: req.user._id }),
            Follow.countDocuments({ follower: req.user._id })
        ]);
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        return res.status(200).json({
            success: true,
            profile: { ...user, followersCount, followingCount }
        });
    } catch (error) {
        return next(error);
    }
};

exports.updateMyProfile = async (req, res, next) => {
    try {
        const body = req.body && typeof req.body === "object" ? req.body : {};
        const updates = {};
        if (Object.prototype.hasOwnProperty.call(body, "about")) {
            if (typeof body.about !== "string" || body.about.trim().length > 500) {
                return res.status(400).json({
                    success: false,
                    message: "About me must be text with a maximum of 500 characters."
                });
            }
            updates.about = body.about.trim();
        }
        if (Object.prototype.hasOwnProperty.call(body, "username")) {
            if (typeof body.username !== "string" ||
                !/^[a-zA-Z0-9_]{3,25}$/.test(body.username.trim())) {
                return res.status(400).json({
                    success: false,
                    message: "Username must be 3-25 characters and contain only letters, numbers or underscores."
                });
            }
            updates.username = body.username.trim().toLowerCase();
        }
        if (!Object.keys(updates).length) {
            return res.status(400).json({
                success: false,
                message: "Provide a username or About me update."
            });
        }

        const user = await User.findByIdAndUpdate(req.user._id, updates, {
            new: true,
            runValidators: true
        }).select("_id name username email about isEmailVerified createdAt").lean();
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        return res.status(200).json({ success: true, profile: user });
    } catch (error) {
        if (error.code === 11000 && error.keyPattern?.username) {
            return res.status(409).json({
                success: false,
                message: "That username is already in use."
            });
        }
        return next(error);
    }
};

exports.searchUsers = async (req, res, next) => {
    try {
        const query = typeof req.query.query === "string" ? req.query.query.trim() : "";
        if (query.length < 2 || query.length > 25) {
            return res.status(400).json({
                success: false,
                message: "Search with 2 to 25 characters."
            });
        }

        const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const users = await User.find({
            _id: { $ne: req.user._id },
            $or: [
                { username: { $regex: escapedQuery, $options: "i" } },
                { name: { $regex: escapedQuery, $options: "i" } }
            ]
        })
            .select("_id name username about createdAt")
            .sort({ username: 1 })
            .limit(20)
            .lean();
        const followingIds = users.length
            ? await Follow.find({
                follower: req.user._id,
                following: { $in: users.map(user => user._id) }
            }).distinct("following")
            : [];
        const followingSet = new Set(followingIds.map(String));

        return res.status(200).json({
            success: true,
            users: users.map(user => ({
                ...publicProfile(user),
                isFollowing: followingSet.has(String(user._id))
            }))
        });
    } catch (error) {
        return next(error);
    }
};

exports.getConnections = direction => async (req, res, next) => {
    try {
        const page = pageInfo(req.query);
        if (!page) {
            return res.status(400).json({
                success: false,
                message: "page must be a positive integer."
            });
        }

        const filter = direction === "followers"
            ? { following: req.user._id }
            : { follower: req.user._id };
        const populateField = direction === "followers" ? "follower" : "following";
        const [total, follows] = await Promise.all([
            Follow.countDocuments(filter),
            Follow.find(filter)
                .sort({ createdAt: -1 })
                .skip((page.page - 1) * page.limit)
                .limit(page.limit)
                .populate({ path: populateField, select: "name username about createdAt" })
                .lean()
        ]);
        const users = follows
            .map(follow => follow[populateField])
            .filter(Boolean);
        const followingIds = users.length
            ? await Follow.find({
                follower: req.user._id,
                following: { $in: users.map(user => user._id) }
            }).distinct("following")
            : [];
        const followingSet = new Set(followingIds.map(String));

        return res.status(200).json({
            success: true,
            users: users.map(user => ({
                ...publicProfile(user),
                isFollowing: followingSet.has(String(user._id))
            })),
            page: page.page,
            limit: page.limit,
            total
        });
    } catch (error) {
        return next(error);
    }
};

exports.getProfile = async (req, res, next) => {
    try {
        const username = String(req.params.username || "").toLowerCase();
        const user = await User.findOne({ username })
            .select("_id name username about createdAt")
            .lean();
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        const [followersCount, followingCount, existingFollow, accounts] = await Promise.all([
            Follow.countDocuments({ following: user._id }),
            Follow.countDocuments({ follower: user._id }),
            Follow.findOne({ follower: req.user._id, following: user._id }).select("_id").lean(),
            PlatformAccount.find({ user: user._id })
                .select("_id platform handle profileUrl isVerified verificationStatus currentStats")
                .sort({ platform: 1, createdAt: 1 })
                .lean()
        ]);

        const isOwner = String(user._id) === String(req.user._id);
        return res.status(200).json({
            success: true,
            profile: {
                ...publicProfile(user),
                followersCount,
                followingCount,
                isFollowing: Boolean(existingFollow),
                isOwner,
                accounts: accounts.map(account => ({
                    _id: account._id,
                    platform: account.platform,
                    handle: account.handle,
                    profileUrl: account.profileUrl,
                    isVerified: Boolean(account.isVerified),
                    verificationStatus: account.verificationStatus,
                    stats: publicStats(account.currentStats)
                })),
                ...(isOwner ? {
                    email: req.user.email,
                    isEmailVerified: Boolean(req.user.isEmailVerified)
                } : {})
            }
        });
    } catch (error) {
        return next(error);
    }
};

exports.getProfileConnections = direction => async (req, res, next) => {
    try {
        const page = pageInfo(req.query);
        if (!page) {
            return res.status(400).json({
                success: false,
                message: "page must be a positive integer."
            });
        }
        const user = await User.findOne({ username: String(req.params.username).toLowerCase() })
            .select("_id")
            .lean();
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        const filter = direction === "followers"
            ? { following: user._id }
            : { follower: user._id };
        const populateField = direction === "followers" ? "follower" : "following";
        const [total, follows] = await Promise.all([
            Follow.countDocuments(filter),
            Follow.find(filter)
                .sort({ createdAt: -1 })
                .skip((page.page - 1) * page.limit)
                .limit(page.limit)
                .populate({ path: populateField, select: "name username about createdAt" })
                .lean()
        ]);
        return res.status(200).json({
            success: true,
            users: follows
                .map(follow => follow[populateField])
                .filter(Boolean)
                .map(publicProfile),
            page: page.page,
            limit: page.limit,
            total
        });
    } catch (error) {
        return next(error);
    }
};

exports.followUser = async (req, res, next) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(404).json({ success: false, message: "User not found" });
        }
        if (String(req.params.id) === String(req.user._id)) {
            return res.status(400).json({ success: false, message: "You cannot follow yourself." });
        }
        const target = await User.findById(req.params.id).select("_id").lean();
        if (!target) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        try {
            await Follow.create({ follower: req.user._id, following: target._id });
        } catch (error) {
            if (error.code !== 11000) throw error;
        }

        return res.status(200).json({ success: true, following: true });
    } catch (error) {
        return next(error);
    }
};

exports.unfollowUser = async (req, res, next) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(404).json({ success: false, message: "User not found" });
        }
        await Follow.findOneAndDelete({
            follower: req.user._id,
            following: req.params.id
        });
        return res.status(200).json({ success: true, following: false });
    } catch (error) {
        return next(error);
    }
};