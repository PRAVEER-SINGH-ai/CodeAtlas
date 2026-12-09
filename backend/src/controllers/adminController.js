const mongoose = require("mongoose");
const User = require("../models/User");
const Review = require("../models/Review");
const Issue = require("../models/Issue");
const PlatformAccount = require("../models/PlatformAccount");
const StatsSnapshot = require("../models/StatsSnapshot");
const { effectiveRole } = require("../utils/userAccess");
const { createNotification } = require("../services/notificationService");
const deleteUserData = require("../utils/deleteUserData");

const METRICS = {
    problemsSolved: { weight: 0.30 },
    rating: {
        weight: 0.25
    },
    contestsParticipated: { weight: 0.15 },
    accuracy: { weight: 0.10 },
    activity: { weight: 0.10 },
    rank: { weight: 0.10 }
};

const RATING_REFERENCE = {
    codeforces: 3000,
    leetcode: 3000,
    codechef: 2500,
    atcoder: 3000,
    geeksforgeeks: 2500
};

function pagination(query) {
    const pageRaw = query.page === undefined ? "1" : String(query.page);
    const limitRaw = query.limit === undefined ? "50" : String(query.limit);
    if (!/^[1-9]\d*$/.test(pageRaw) || !/^[1-9]\d*$/.test(limitRaw)) return null;
    return {
        page: Math.min(Number(pageRaw), 1000000),
        limit: Math.min(Number(limitRaw), 100)
    };
}

function numberValue(value, minimum = 0, maximum = Infinity) {
    if (value === null || value === undefined || value === "") return null;
    const number = Number(value);
    return Number.isFinite(number) && number >= minimum && number <= maximum
        ? number
        : null;
}

function hasMetric(stats, key) {
    return !Array.isArray(stats && stats.availableMetrics) ||
        stats.availableMetrics.includes(key);
}

function statValue(current, snapshot, key, min, max, metric = key) {
    const currentValue = hasMetric(current, metric)
        ? numberValue(current && current[key], min, max)
        : null;
    return currentValue === null
        ? hasMetric(snapshot, metric)
            ? numberValue(snapshot && snapshot[key], min, max)
            : null
        : currentValue;
}

function normalizeCapped(value, reference) {
    return value === null || !reference
        ? null
        : Math.min(value / reference, 1) * 100;
}

function normalizeRank(rank) {
    return rank === null ? null : 100 / (1 + Math.log10(rank));
}

function average(values) {
    const available = values.filter(value => value !== null);
    return available.length
        ? available.reduce((sum, value) => sum + value, 0) / available.length
        : null;
}

function accountMetrics(account, snapshot) {
    const current = account.currentStats || {};
    const totalSolved = statValue(current, snapshot, "problemsSolved", 0);
    const difficultyKeys = [
        "easyProblemsSolved",
        "mediumProblemsSolved",
        "hardProblemsSolved"
    ];
    const difficultySources = [
        current.difficultyStatsAvailable === false ? null : current,
        snapshot && (
            Array.isArray(snapshot.availableMetrics)
                ? difficultyKeys.every(key => snapshot.availableMetrics.includes(key))
                : current.difficultyStatsAvailable === true
        ) ? snapshot : null
    ].filter(Boolean);
    const difficultySource = difficultySources.find(source =>
        difficultyKeys.every(key =>
            hasMetric(source, key) && numberValue(source[key], 0) !== null
        )
    );
    const difficultyCounts = difficultySource
        ? difficultyKeys.map(key => numberValue(difficultySource[key], 0))
        : null;
    const weightedSolved = difficultyCounts
        ? difficultyCounts[0] + difficultyCounts[1] * 2 + difficultyCounts[2] * 3
        : totalSolved;
    const solvedReference = difficultyCounts ? 2000 : 1000;

    const currentRating = statValue(current, snapshot, "rating", 0);
    const peakRating = statValue(current, snapshot, "maxRating", 0, Infinity, "peakRating");
    const ratingReference = RATING_REFERENCE[account.platform];
    const currentRatingScore = normalizeCapped(currentRating, ratingReference);
    const peakRatingScore = normalizeCapped(peakRating, ratingReference);
    const ratingScores = [currentRatingScore, peakRatingScore]
        .filter(value => value !== null);

    const contests = statValue(current, snapshot, "contestsParticipated", 0);
    const contestsScore = normalizeCapped(contests, 100);

    let accuracy = statValue(current, snapshot, "accuracy", 0, 100);
    if (accuracy === null) {
        const total = current.submissionStatsAvailable === false
            ? null
            : numberValue(current.totalSubmissions, 1);
        const accepted = numberValue(current.acceptedSubmissions, 0);
        if (total !== null && accepted !== null && accepted <= total) {
            accuracy = accepted / total * 100;
        } else if (hasMetric(snapshot, "accuracy")) {
            const snapshotTotal = numberValue(snapshot && snapshot.totalSubmissions, 1);
            const snapshotAccepted = numberValue(snapshot && snapshot.acceptedSubmissions, 0);
            if (snapshotTotal !== null && snapshotAccepted !== null && snapshotAccepted <= snapshotTotal) {
                accuracy = snapshotAccepted / snapshotTotal * 100;
            }
        }
    }
    const activityComponents = [
        {
            name: "streak",
            value: hasMetric(current, "streak")
                ? numberValue(current.activityCalendar && current.activityCalendar.streak, 0)
                : null
        },
        {
            name: "totalActiveDays",
            value: hasMetric(current, "totalActiveDays")
                ? numberValue(current.activityCalendar && current.activityCalendar.totalActiveDays, 0)
                : null
        }
    ].filter(item => item.value !== null)
        .map(item => ({
            ...item,
            normalizedScore: normalizeCapped(item.value, 365)
        }));
    const rankComponents = [
        {
            name: "globalRank",
            value: statValue(current, snapshot, "globalRank", 1)
        },
        {
            name: "countryRank",
            value: statValue(current, snapshot, "countryRank", 1)
        }
    ].filter(item => item.value !== null)
        .map(item => ({
            ...item,
            normalizedScore: normalizeRank(item.value)
        }));

    return {
        problemsSolved: {
            value: weightedSolved,
            mode: difficultyCounts ? "difficultyWeighted" : "totalSolved",
            difficultyCounts: difficultyCounts
                ? {
                    easy: difficultyCounts[0],
                    medium: difficultyCounts[1],
                    hard: difficultyCounts[2],
                    weights: { easy: 1, medium: 2, hard: 3 }
                }
                : null,
            reference: solvedReference,
            normalizedScore: normalizeCapped(weightedSolved, solvedReference)
        },
        rating: {
            currentRating,
            peakRating,
            currentNormalizedScore: currentRatingScore,
            peakNormalizedScore: peakRatingScore,
            normalizedScore: average(ratingScores)
        },
        contestsParticipated: {
            value: contests,
            reference: 100,
            normalizedScore: contestsScore
        },
        accuracy: {
            value: accuracy,
            reference: 100,
            normalizedScore: normalizeCapped(accuracy, 100)
        },
        activity: {
            components: activityComponents,
            normalizedScore: average(activityComponents.map(item => item.normalizedScore))
        },
        rank: {
            components: rankComponents,
            normalizedScore: average(rankComponents.map(item => item.normalizedScore))
        }
    };
}

function round(value) {
    return Number(value.toFixed(2));
}

function calculateUserScore(accounts, latestSnapshots) {
    const byPlatform = new Map();
    for (const account of accounts) {
        if (!byPlatform.has(account.platform)) byPlatform.set(account.platform, []);
        byPlatform.get(account.platform).push(
            accountMetrics(account, latestSnapshots.get(String(account._id)))
        );
    }

    const platformScores = [];
    for (const [platform, metricsByAccount] of byPlatform.entries()) {
        const metrics = {};
        let weightedTotal = 0;
        let availableWeight = 0;

        for (const [key, config] of Object.entries(METRICS)) {
            const available = metricsByAccount
                .map(item => item[key])
                .filter(item => item.normalizedScore !== null);
            const normalizedScore = average(available.map(item => item.normalizedScore));

            metrics[key] = {
                components: available,
                normalizedScore: normalizedScore === null ? null : round(normalizedScore),
                weight: config.weight,
                available: normalizedScore !== null
            };
            if (normalizedScore !== null) {
                weightedTotal += normalizedScore * config.weight;
                availableWeight += config.weight;
            }
        }

        platformScores.push({
            platform,
            verifiedAccountCount: metricsByAccount.length,
            score: availableWeight ? round(weightedTotal / availableWeight) : null,
            metrics
        });
    }
    platformScores.sort((a, b) => a.platform.localeCompare(b.platform));

    const scoredPlatforms = platformScores.filter(item => item.score !== null);
    const codeAtlasScore = scoredPlatforms.length
        ? round(
            scoredPlatforms.reduce((sum, item) => sum + item.score, 0) /
            scoredPlatforms.length * 10
        )
        : null;

    return {
        codeAtlasScore,
        scoreBreakdown: {
            formula: "Available solved, rating, contests, accuracy, activity, and rank components use 30/25/15/10/10/10 weights, reweighted per platform; distinct platform scores are averaged and multiplied by 10.",
            metricWeights: {
                problemsSolved: 0.30,
                rating: 0.25,
                contestsParticipated: 0.15,
                accuracy: 0.10,
                activity: 0.10,
                rank: 0.10
            },
            references: {
                problemsSolved: {
                    totalSolved: 1000,
                    difficultyWeighted: 2000,
                    difficultyWeights: { easy: 1, medium: 2, hard: 3 }
                },
                rating: RATING_REFERENCE,
                contestsParticipated: 100,
                accuracy: 100,
                activity: { streakDays: 365, totalActiveDays: 365 },
                rank: "100 / (1 + log10(rank)); lower ranks score higher"
            },
            platformCount: scoredPlatforms.length,
            platformScores
        }
    };
}

async function getScoresForUsers(users) {
    if (!users.length) return new Map();
    const userIds = users.map(user => user._id);
    const accounts = await PlatformAccount.find({
        user: { $in: userIds },
        $or: [{ verificationStatus: "verified" }, { isVerified: true }]
    })
        .select("_id user platform currentStats")
        .lean();
    const snapshots = accounts.length
        ? await StatsSnapshot.find({
            account: { $in: accounts.map(account => account._id) }
        })
            .sort({ account: 1, capturedAt: -1 })
            .select("account rating maxRating globalRank countryRank problemsSolved easyProblemsSolved mediumProblemsSolved hardProblemsSolved contestsParticipated accuracy totalSubmissions acceptedSubmissions availableMetrics capturedAt")
            .lean()
        : [];
    const latestSnapshots = new Map();
    for (const snapshot of snapshots) {
        const accountId = String(snapshot.account);
        if (!latestSnapshots.has(accountId)) latestSnapshots.set(accountId, snapshot);
    }

    const accountsByUser = new Map();
    for (const account of accounts) {
        const userId = String(account.user);
        if (!accountsByUser.has(userId)) accountsByUser.set(userId, []);
        accountsByUser.get(userId).push(account);
    }
    return new Map(users.map(user => [
        String(user._id),
        calculateUserScore(accountsByUser.get(String(user._id)) || [], latestSnapshots)
    ]));
}

exports.getOverview = async (req, res, next) => {
    try {
        const pageInfo = pagination(req.query);
        const unverifiedPageInfo = pagination({
            page: req.query.unverifiedPage,
            limit: req.query.limit
        });
        if (!pageInfo || !unverifiedPageInfo) {
            return res.status(400).json({ success: false, message: "page and limit must be positive integers" });
        }

        const [totalUsers, totalReviews, averageRating, totalIssues, pendingIssues, allUsers] =
            await Promise.all([
                User.countDocuments(),
                Review.countDocuments(),
                Review.aggregate([{ $group: { _id: null, average: { $avg: "$rating" } } }]),
                Issue.countDocuments(),
                Issue.countDocuments({ status: "pending" }),
                User.find({})
                    .select("_id name email username role isEmailVerified createdAt")
                    .lean()
            ]);

        const scores = await getScoresForUsers(allUsers);
        const users = allUsers.map(user => ({
            _id: user._id,
            name: user.name,
            email: user.email,
            username: user.username,
            role: effectiveRole(user),
            isEmailVerified: Boolean(user.isEmailVerified),
            createdAt: user.createdAt,
            ...scores.get(String(user._id))
        })).sort((a, b) => {
            if (a.codeAtlasScore === null && b.codeAtlasScore !== null) return 1;
            if (b.codeAtlasScore === null && a.codeAtlasScore !== null) return -1;
            if (a.codeAtlasScore !== b.codeAtlasScore) {
                return (b.codeAtlasScore || 0) - (a.codeAtlasScore || 0);
            }
            return a.username.localeCompare(b.username);
        });
        const verifiedUsers = users.filter(user => user.isEmailVerified);
        const unverifiedUsers = users.filter(user => !user.isEmailVerified);
        const verifiedOffset = (pageInfo.page - 1) * pageInfo.limit;
        const unverifiedOffset = (unverifiedPageInfo.page - 1) * unverifiedPageInfo.limit;

        return res.status(200).json({
            success: true,
            summary: {
                totalUsers,
                verifiedUsers: verifiedUsers.length,
                unverifiedUsers: unverifiedUsers.length,
                totalReviews,
                averageRating: averageRating.length ? round(averageRating[0].average) : null,
                totalIssues,
                pendingIssues
            },
            users: verifiedUsers.slice(verifiedOffset, verifiedOffset + pageInfo.limit),
            unverifiedUsers: unverifiedUsers.slice(
                unverifiedOffset,
                unverifiedOffset + unverifiedPageInfo.limit
            ),
            page: pageInfo.page,
            limit: pageInfo.limit,
            total: totalUsers,
            verifiedTotal: verifiedUsers.length,
            unverifiedTotal: unverifiedUsers.length
        });
    } catch (error) {
        return next(error);
    }
};

exports.deleteUser = async (req, res, next) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(404).json({ success: false, message: "User not found" });
        }
        if (String(req.params.id) === String(req.user._id)) {
            return res.status(400).json({
                success: false,
                message: "You cannot delete your own admin account from this page."
            });
        }

        const target = await User.findById(req.params.id).select("_id role").lean();
        if (!target) {
            return res.status(404).json({ success: false, message: "User not found" });
        }
        if (effectiveRole(target) === "admin") {
            return res.status(403).json({
                success: false,
                message: "Admin accounts cannot be deleted from user management."
            });
        }

        await deleteUserData(target._id);
        return res.status(200).json({
            success: true,
            message: "User and associated data deleted."
        });
    } catch (error) {
        return next(error);
    }
};

exports.getReviews = async (req, res, next) => {
    try {
        const pageInfo = pagination(req.query);
        if (!pageInfo) {
            return res.status(400).json({ success: false, message: "page and limit must be positive integers" });
        }
        const [records, total] = await Promise.all([
            Review.find({})
                .select("_id user rating review createdAt")
                .populate({ path: "user", select: "name email" })
                .sort({ createdAt: -1 })
                .skip((pageInfo.page - 1) * pageInfo.limit)
                .limit(pageInfo.limit)
                .lean(),
            Review.countDocuments()
        ]);
        const reviews = records.map(record => ({
            _id: record._id,
            user: record.user ? { name: record.user.name, email: record.user.email } : null,
            rating: record.rating,
            review: record.review,
            createdAt: record.createdAt
        }));
        return res.status(200).json({
            success: true,
            reviews,
            total,
            page: pageInfo.page,
            limit: pageInfo.limit
        });
    } catch (error) {
        return next(error);
    }
};

exports.getIssues = async (req, res, next) => {
    try {
        const pageInfo = pagination(req.query);
        if (!pageInfo) {
            return res.status(400).json({ success: false, message: "page and limit must be positive integers" });
        }
        const status = req.query.status || "all";
        const statuses = ["all", "pending", "accepted", "rejected", "resolved"];
        if (!statuses.includes(status)) {
            return res.status(400).json({ success: false, message: "Invalid issue status filter" });
        }
        const filter = status === "all" ? {} : { status };
        const [records, total] = await Promise.all([
            Issue.find(filter)
                .select("_id user title platform description status adminNote createdAt updatedAt")
                .populate({ path: "user", select: "name email username" })
                .sort({ createdAt: -1 })
                .skip((pageInfo.page - 1) * pageInfo.limit)
                .limit(pageInfo.limit)
                .lean(),
            Issue.countDocuments(filter)
        ]);
        const issues = records.map(issue => ({
            _id: issue._id,
            user: issue.user
                ? { name: issue.user.name, email: issue.user.email, username: issue.user.username }
                : null,
            title: issue.title,
            platform: issue.platform,
            description: issue.description,
            status: issue.status,
            adminNote: issue.adminNote,
            createdAt: issue.createdAt,
            updatedAt: issue.updatedAt
        }));
        return res.status(200).json({
            success: true,
            issues,
            total,
            page: pageInfo.page,
            limit: pageInfo.limit
        });
    } catch (error) {
        return next(error);
    }
};

exports.updateIssue = async (req, res, next) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: "Invalid issue id" });
        }
        const body = req.body || {};
        if (body.status !== undefined &&
            !["pending", "accepted", "rejected", "resolved"].includes(body.status)) {
            return res.status(400).json({ success: false, message: "Invalid issue status" });
        }
        if (body.adminNote !== undefined &&
            (typeof body.adminNote !== "string" || body.adminNote.trim().length > 2000)) {
            return res.status(400).json({ success: false, message: "Admin note must be at most 2000 characters" });
        }
        if (body.status === undefined && body.adminNote === undefined) {
            return res.status(400).json({ success: false, message: "Provide status or adminNote" });
        }

        const issue = await Issue.findById(req.params.id);
        if (!issue) {
            return res.status(404).json({ success: false, message: "Issue not found" });
        }

        const previousStatus = issue.status;
        let nextStatus = previousStatus;
        if (body.status && body.status !== previousStatus) {
            const allowedTransitions = {
                pending: ["accepted", "rejected"],
                accepted: ["resolved"],
                rejected: ["resolved"],
                resolved: []
            };
            if (!allowedTransitions[previousStatus].includes(body.status)) {
                return res.status(409).json({
                    success: false,
                    message: `Issue cannot transition from ${previousStatus} to ${body.status}`
                });
            }
            nextStatus = body.status;
        }
        const update = { status: nextStatus };
        if (body.adminNote !== undefined) update.adminNote = body.adminNote.trim();
        const updatedIssue = await Issue.findOneAndUpdate(
            { _id: issue._id, status: previousStatus },
            { $set: update },
            { new: true, runValidators: true }
        ).populate({ path: "user", select: "name email username" });
        if (!updatedIssue) {
            return res.status(409).json({
                success: false,
                message: "Issue changed while this update was being applied; reload and retry"
            });
        }
        if (updatedIssue.status !== previousStatus) {
            const notificationMessage = updatedIssue.adminNote
                ? `Your issue report status changed to ${updatedIssue.status}. Admin note: ${updatedIssue.adminNote}`
                : `Your issue report status changed to ${updatedIssue.status}.`;
            await createNotification({
                user: updatedIssue.user && updatedIssue.user._id
                    ? updatedIssue.user._id
                    : updatedIssue.user,
                type: "feedback_update",
                title: "Issue report updated",
                message: notificationMessage.slice(0, 1000),
                data: { issueId: String(updatedIssue._id), status: updatedIssue.status }
            });
        }
        return res.status(200).json({
            success: true,
            issue: {
                _id: updatedIssue._id,
                user: updatedIssue.user
                    ? {
                        name: updatedIssue.user.name,
                        email: updatedIssue.user.email,
                        username: updatedIssue.user.username
                    }
                    : null,
                title: updatedIssue.title,
                platform: updatedIssue.platform,
                description: updatedIssue.description,
                status: updatedIssue.status,
                adminNote: updatedIssue.adminNote,
                createdAt: updatedIssue.createdAt,
                updatedAt: updatedIssue.updatedAt
            }
        });
    } catch (error) {
        return next(error);
    }
};
