const ContestParticipation = require("../models/ContestParticipation");
const Follow = require("../models/Follow");
const Issue = require("../models/Issue");
const LeetCodeGoal = require("../models/LeetCodeGoal");
const Notification = require("../models/Notification");
const PlatformAccount = require("../models/PlatformAccount");
const RatingHistory = require("../models/RatingHistory");
const Review = require("../models/Review");
const StatsSnapshot = require("../models/StatsSnapshot");
const StudyList = require("../models/StudyList");
const User = require("../models/User");

async function deleteUserData(userId) {
    const accounts = await PlatformAccount.find({ user: userId }).select("_id").lean();
    const accountIds = accounts.map(account => account._id);

    await Promise.all([
        ContestParticipation.deleteMany({ user: userId }),
        Follow.deleteMany({
            $or: [{ follower: userId }, { following: userId }]
        }),
        Issue.deleteMany({ user: userId }),
        LeetCodeGoal.deleteMany({ user: userId }),
        Notification.deleteMany({ user: userId }),
        RatingHistory.deleteMany({ user: userId }),
        Review.deleteMany({ user: userId }),
        StatsSnapshot.deleteMany({ user: userId }),
        StudyList.deleteMany({ user: userId }),
        ...(accountIds.length ? [
            RatingHistory.deleteMany({ account: { $in: accountIds } }),
            StatsSnapshot.deleteMany({ account: { $in: accountIds } }),
            StudyList.deleteMany({ account: { $in: accountIds } }),
            LeetCodeGoal.deleteMany({ account: { $in: accountIds } })
        ] : []),
        PlatformAccount.deleteMany({ user: userId })
    ]);

    await User.findByIdAndDelete(userId);
}

module.exports = deleteUserData;