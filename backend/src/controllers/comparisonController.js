const User = require("../models/User");
const PlatformAccount = require("../models/PlatformAccount");
const { compareProfiles, compareTopicStats } = require("../services/comparisonService");

exports.compare = async (req, res, next) => {
    try {
        const { profiles } = req.body;

        if (!Array.isArray(profiles) ||
            profiles.length < 2 ||
            profiles.length > 5) {
            return res.status(400).json({
                success: false,
                message: "Provide between 2 and 5 profiles"
            });
        }

        for (const item of profiles) {
            if (
                !item ||
                typeof item.platform !== "string" ||
                typeof item.handle !== "string" ||
                !item.platform.trim() ||
                !item.handle.trim() ||
                item.handle.trim().length > 100
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Every profile needs a valid platform and handle"
                });
            }
        }

        const selectedPlatforms = new Set(
            profiles.map(item => item.platform.trim().toLowerCase())
        );
        if (selectedPlatforms.size !== 1) {
            return res.status(400).json({
                success: false,
                message: "Platform profile comparisons require profiles from the same platform."
            });
        }

        const result = await compareProfiles(profiles);

        res.status(200).json({
            success: true,
            message: "Comparison generated",
            ...result
        });
    } catch (error) {
        next(error);
    }
};

exports.compareUsers = async (req, res, next) => {
    try {
        const { username1, username2 } = req.body;

        if (
            typeof username1 !== "string" ||
            typeof username2 !== "string" ||
            !username1.trim() ||
            !username2.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Enter both CodeAtlas usernames."
            });
        }

        const firstUsername = username1.trim().toLowerCase();
        const secondUsername = username2.trim().toLowerCase();

        if (firstUsername === secondUsername) {
            return res.status(400).json({
                success: false,
                message: "You must compare two different CodeAtlas users."
            });
        }

        const [firstUser, secondUser] = await Promise.all([
            User.findOne({ username: firstUsername })
                .select("_id username name"),
            User.findOne({ username: secondUsername })
                .select("_id username name")
        ]);

        if (!firstUser || !secondUser) {
            return res.status(404).json({
                success: false,
                message: "One or both CodeAtlas usernames were not found."
            });
        }

        if (firstUser._id.equals(secondUser._id)) {
            return res.status(400).json({
                success: false,
                message: "You must compare two different CodeAtlas users."
            });
        }

        const accounts = await PlatformAccount.find({
            user: { $in: [firstUser._id, secondUser._id] },
            isVerified: true
        }).select(
            "user platform handle profileUrl currentStats lastSyncedAt isVerified"
        );

        const publicUser = (user) => ({
            id: user._id,
            username: user.username,
            name: user.name,
            accounts: accounts
                .filter(account => account.user.equals(user._id))
                .map(account => ({
                    platform: account.platform,
                    handle: account.handle,
                    profileUrl: account.profileUrl,
                    isVerified: account.isVerified,
                    currentStats: {
                        submissionStatsAvailable: account.currentStats?.submissionStatsAvailable ??
                            ["codeforces", "leetcode"].includes(account.platform),
                        rating: account.currentStats?.rating ?? null,
                        maxRating: account.currentStats?.maxRating ?? null,
                        problemsSolved: account.currentStats?.problemsSolved ?? null,
                        easyProblemsSolved: account.currentStats?.easyProblemsSolved ?? null,
                        mediumProblemsSolved: account.currentStats?.mediumProblemsSolved ?? null,
                        hardProblemsSolved: account.currentStats?.hardProblemsSolved ?? null,
                        difficultyStatsAvailable: account.currentStats?.difficultyStatsAvailable ??
                            ["leetcode", "geeksforgeeks"].includes(account.platform),
                        contestsParticipated: account.currentStats?.contestsParticipated ?? null,
                        totalSubmissions: account.currentStats?.submissionStatsAvailable === false ||
                            !["codeforces", "leetcode"].includes(account.platform)
                            ? null
                            : account.currentStats?.totalSubmissions ?? null,
                        acceptedSubmissions: account.currentStats?.submissionStatsAvailable === false ||
                            !["codeforces", "leetcode"].includes(account.platform)
                            ? null
                            : account.currentStats?.acceptedSubmissions ?? null,
                        topicStats: Array.isArray(account.currentStats?.topicStats)
                            ? account.currentStats.topicStats
                            : [],
                        activityCalendar: account.currentStats?.activityCalendar
                            ? {
                                streak: account.currentStats.activityCalendar.streak ?? null,
                                totalActiveDays: account.currentStats.activityCalendar.totalActiveDays ?? null
                            }
                            : null
                    },
                    lastSyncedAt: account.lastSyncedAt
                }))
        });

        const left = publicUser(firstUser);
        const right = publicUser(secondUser);

        const platforms = [
            "codeforces",
            "leetcode",
            "codechef",
            "atcoder",
            "geeksforgeeks"
        ];

        const metricDefinitions = [
            { key: "rating", label: "Current rating" },
            { key: "maxRating", label: "Maximum rating" },
            { key: "problemsSolved", label: "Problems solved" },
            { key: "contestsParticipated", label: "Contests participated" },
            { key: "totalSubmissions", label: "Total submissions" },
            { key: "acceptedSubmissions", label: "Accepted submissions" }
        ];

        const comparisons = platforms.map(platform => {
            const account1 = left.accounts.find(a => a.platform === platform) || null;
            const account2 = right.accounts.find(a => a.platform === platform) || null;
            const platformMetrics = platform === "leetcode"
                ? [
                    ...metricDefinitions,
                    { key: "easyProblemsSolved", label: "Easy problems solved" },
                    { key: "mediumProblemsSolved", label: "Medium problems solved" },
                    { key: "hardProblemsSolved", label: "Hard problems solved" },
                    { key: "activityCalendar.streak", label: "Current active streak (days)" },
                    { key: "activityCalendar.totalActiveDays", label: "Total active days" }
                ]
                : platform === "geeksforgeeks"
                    ? [
                        ...metricDefinitions,
                        { key: "easyProblemsSolved", label: "Easy problems solved" },
                        { key: "mediumProblemsSolved", label: "Medium problems solved" },
                        { key: "hardProblemsSolved", label: "Hard problems solved" }
                    ]
                    : metricDefinitions;

            const getValue = (account, key) => key
                .split(".")
                .reduce((value, part) => value?.[part], account?.currentStats) ?? null;

            const metrics = platformMetrics.map(definition => {
                const value1 = getValue(account1, definition.key);
                const value2 = getValue(account2, definition.key);

                const comparable =
                    typeof value1 === "number" &&
                    Number.isFinite(value1) &&
                    typeof value2 === "number" &&
                    Number.isFinite(value2);

                return {
                    key: definition.key,
                    label: definition.label,
                    value1,
                    value2,
                    comparable,
                    leader: comparable
                        ? value1 === value2 ? "tie" : value1 > value2 ? "user1" : "user2"
                        : null,
                    difference: comparable ? Math.abs(value1 - value2) : null
                };
            });

            return {
                platform,
                account1,
                account2,
                connectedByBoth: Boolean(account1 && account2),
                metrics,
                topicComparison: ["leetcode", "codeforces"].includes(platform)
                    ? compareTopicStats([
                        {
                            handle: left.username,
                            platform,
                            topicStats: account1?.currentStats?.topicStats
                        },
                        {
                            handle: right.username,
                            platform,
                            topicStats: account2?.currentStats?.topicStats
                        }
                    ])
                    : null
            };
        });

        const aggregateStats = (user) => {
            const keys = [
                "problemsSolved",
                "contestsParticipated",
                "totalSubmissions",
                "acceptedSubmissions",
                "easyProblemsSolved",
                "mediumProblemsSolved",
                "hardProblemsSolved"
            ];
            const stats = {};

            keys.forEach(key => {
                const eligibleAccounts = ["easyProblemsSolved", "mediumProblemsSolved", "hardProblemsSolved"].includes(key)
                    ? user.accounts.filter(account =>
                        ["leetcode", "geeksforgeeks"].includes(account.platform) &&
                        account.currentStats?.difficultyStatsAvailable !== false
                    )
                    : user.accounts;
                const values = eligibleAccounts
                    .map(account => account.currentStats?.[key])
                    .filter(value => typeof value === "number" && Number.isFinite(value));
                stats[key] = values.length
                    ? values.reduce((sum, value) => sum + value, 0)
                    : null;
            });
            stats.difficultyStatsAvailable = user.accounts.some(account =>
                ["leetcode", "geeksforgeeks"].includes(account.platform) &&
                account.currentStats?.difficultyStatsAvailable !== false
            );

            const accuracyRecords = user.accounts
                .map(account => account.currentStats || {})
                .filter(accountStats =>
                    Number.isFinite(accountStats.totalSubmissions) &&
                    accountStats.totalSubmissions > 0 &&
                    Number.isFinite(accountStats.acceptedSubmissions)
                );
            const accuracySubmissions = accuracyRecords.reduce(
                (sum, accountStats) => sum + accountStats.totalSubmissions,
                0
            );
            const accuracyAccepted = accuracyRecords.reduce(
                (sum, accountStats) => sum + accountStats.acceptedSubmissions,
                0
            );
            stats.accuracy = accuracySubmissions
                ? Number(((accuracyAccepted / accuracySubmissions) * 100).toFixed(2))
                : null;

            return stats;
        };

        const aggregateTopicStats = (user) => user.accounts.flatMap(account =>
            (account.currentStats?.topicStats || [])
                .filter(topic => topic && typeof topic.slug === "string")
                .map(topic => ({
                    ...topic,
                    slug: `${account.platform}:${topic.slug}`,
                    name: `${account.platform} · ${topic.name || topic.slug}`
                }))
        );

        const mixedProfiles = [left, right].map(user => ({
            handle: user.username,
            platform: "all",
            stats: aggregateStats(user),
            topicStats: aggregateTopicStats(user)
        }));
        const compareAggregateMetric = (key, label) => {
            const value1 = mixedProfiles[0].stats[key];
            const value2 = mixedProfiles[1].stats[key];
            const comparable = Number.isFinite(value1) && Number.isFinite(value2);

            return {
                key,
                label,
                value1,
                value2,
                comparable,
                leader: !comparable
                    ? null
                    : value1 === value2 ? "tie" : value1 > value2 ? "user1" : "user2",
                difference: comparable ? Math.abs(value1 - value2) : null
            };
        };
        const mixedComparison = {
            metrics: [
                compareAggregateMetric("problemsSolved", "Problems solved"),
                compareAggregateMetric("contestsParticipated", "Contests participated"),
                compareAggregateMetric("totalSubmissions", "Total submissions"),
                compareAggregateMetric("acceptedSubmissions", "Accepted submissions"),
                compareAggregateMetric("accuracy", "Submission accuracy (%)"),
                compareAggregateMetric("easyProblemsSolved", "Easy problems solved"),
                compareAggregateMetric("mediumProblemsSolved", "Medium problems solved"),
                compareAggregateMetric("hardProblemsSolved", "Hard problems solved")
            ],
            topicComparison: compareTopicStats(mixedProfiles.map(profile => ({
                handle: profile.handle,
                platform: profile.platform,
                topicStats: profile.topicStats
            }))),
            note: "Totals combine verified accounts across platforms. Problem counts may include duplicates; difficulty labels can vary by platform; submission totals include only platforms that report them. Ratings remain in the platform-specific comparisons."
        };

        return res.status(200).json({
            success: true,
            users: {
                user1: left,
                user2: right
            },
            mixedComparison,
            comparisons,
            note: "Only verified platform accounts are included. Missing or unavailable statistics are not treated as zero."
        });
    } catch (error) {
        next(error);
    }
};
