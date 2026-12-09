const Review = require("../models/Review");
const Issue = require("../models/Issue");

function failure(res, status, message) {
    return res.status(status).json({ success: false, message });
}

exports.upsertReview = async (req, res, next) => {
    try {
        const { rating, review } = req.body || {};
        if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
            return failure(res, 400, "Rating must be a whole number from 1 to 5");
        }
        if (typeof review !== "string" || !review.trim() || review.trim().length > 3000) {
            return failure(res, 400, "Review must contain 1 to 3000 characters");
        }

        const saved = await Review.findOneAndUpdate(
            { user: req.user._id },
            { $set: { rating, review: review.trim() } },
            {
                new: true,
                upsert: true,
                runValidators: true,
                setDefaultsOnInsert: true
            }
        ).select("_id rating review createdAt updatedAt");

        return res.status(200).json({ success: true, review: saved });
    } catch (error) {
        return next(error);
    }
};

exports.getMyReview = async (req, res, next) => {
    try {
        const review = await Review.findOne({ user: req.user._id })
            .select("_id rating review createdAt updatedAt")
            .lean();
        return res.status(200).json({ success: true, review: review || null });
    } catch (error) {
        return next(error);
    }
};

exports.createIssue = async (req, res, next) => {
    try {
        const { title, platform, description } = req.body || {};
        const normalizedPlatform = typeof platform === "string" ? platform.trim().toLowerCase() : "";
        const allowedPlatforms = [
            "codeforces", "leetcode", "codechef", "atcoder", "geeksforgeeks", "other"
        ];
        if (typeof title !== "string" || title.trim().length < 3 || title.trim().length > 120) {
            return failure(res, 400, "Title must contain 3 to 120 characters");
        }
        if (!allowedPlatforms.includes(normalizedPlatform)) {
            return failure(res, 400, "Choose a supported platform or other");
        }
        if (typeof description !== "string" ||
            description.trim().length < 10 ||
            description.trim().length > 5000) {
            return failure(res, 400, "Description must contain 10 to 5000 characters");
        }

        const issue = await Issue.create({
            user: req.user._id,
            title: title.trim(),
            platform: normalizedPlatform,
            description: description.trim()
        });
        return res.status(201).json({ success: true, issue: issueProjection(issue) });
    } catch (error) {
        return next(error);
    }
};

function issueProjection(issue) {
    return {
        _id: issue._id,
        title: issue.title,
        platform: issue.platform,
        description: issue.description,
        status: issue.status,
        adminNote: issue.adminNote,
        createdAt: issue.createdAt,
        updatedAt: issue.updatedAt
    };
}

exports.getMyIssues = async (req, res, next) => {
    try {
        const issues = await Issue.find({ user: req.user._id })
            .select("_id title platform description status adminNote createdAt updatedAt")
            .sort({ createdAt: -1 })
            .lean();
        return res.status(200).json({ success: true, issues });
    } catch (error) {
        return next(error);
    }
};
