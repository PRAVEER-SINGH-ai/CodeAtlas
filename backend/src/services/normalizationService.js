const supportedPlatforms = [
    "codeforces",
    "leetcode",
    "codechef",
    "atcoder",
    "geeksforgeeks"
];

function normalizeProfile(raw, expectedPlatform, expectedHandle) {
    if (!raw || typeof raw !== "object") {
        throw new Error("Platform returned an invalid profile");
    }

    if (raw.platform !== expectedPlatform) {
        throw new Error("Platform adapter returned an unexpected platform");
    }

    if (!supportedPlatforms.includes(expectedPlatform)) {
        throw new Error("Unsupported platform");
    }

    if (!raw.stats || typeof raw.stats !== "object") {
        throw new Error("Profile statistics are missing");
    }

    const stats = raw.stats;
    const submissionStatsAvailable = stats.submissionStatsAvailable === true ||
        (stats.submissionStatsAvailable == null &&
            ["codeforces", "leetcode"].includes(expectedPlatform));

    const numberOrNull = value => {
        if (value === null || value === undefined || value === "") return null;
        const number = Number(value);
        return Number.isFinite(number) ? number : null;
    };
    const totalSubmissions = numberOrNull(stats.totalSubmissions);
    const acceptedSubmissions = numberOrNull(stats.acceptedSubmissions);
    const accuracy = numberOrNull(stats.accuracy) ??
        (submissionStatsAvailable &&
            totalSubmissions > 0 &&
            acceptedSubmissions !== null &&
            acceptedSubmissions <= totalSubmissions
            ? acceptedSubmissions / totalSubmissions * 100
            : null);
    const difficultyStatsAvailable = [
        stats.easyProblemsSolved,
        stats.mediumProblemsSolved,
        stats.hardProblemsSolved
    ].every(value =>
        value !== null &&
        value !== undefined &&
        value !== "" &&
        Number.isFinite(Number(value))
    );
    const activityCalendar = stats.activityCalendar && typeof stats.activityCalendar === "object"
        ? stats.activityCalendar
        : null;

    const nonNegative = (value, field) => {
        const number = numberOrNull(value);

        if (number !== null && number < 0) {
            throw new Error(`Invalid ${field} value`);
        }

        return number;
    };

    const profile = {
        platform: expectedPlatform,
        handle: String(raw.handle || expectedHandle).trim(),
        profileUrl: raw.profileUrl || null,

        identity: {
            name: raw.identity?.name || null,
            country: raw.identity?.country || null,
            organization: raw.identity?.organization || null,
            avatar: raw.identity?.avatar || null
        },

        stats: {
            availableMetrics: [
                ...(numberOrNull(stats.problemsSolved) !== null ? ["problemsSolved"] : []),
                ...(numberOrNull(stats.rating) !== null && numberOrNull(stats.rating) >= 0 ? ["rating"] : []),
                ...(numberOrNull(stats.maxRating) !== null && numberOrNull(stats.maxRating) >= 0 ? ["peakRating"] : []),
                ...(numberOrNull(stats.contestsParticipated) !== null &&
                    numberOrNull(stats.contestsParticipated) >= 0 ? ["contestsParticipated"] : []),
                ...(
                    accuracy !== null ? ["accuracy"] : []
                ),
                ...(difficultyStatsAvailable
                    ? ["easyProblemsSolved", "mediumProblemsSolved", "hardProblemsSolved"]
                    : []),
                ...(numberOrNull(stats.globalRank) !== null && numberOrNull(stats.globalRank) >= 1 ? ["globalRank"] : []),
                ...(numberOrNull(stats.countryRank) !== null && numberOrNull(stats.countryRank) >= 1 ? ["countryRank"] : []),
                ...(numberOrNull(activityCalendar && activityCalendar.streak) !== null ? ["streak"] : []),
                ...(numberOrNull(activityCalendar && activityCalendar.totalActiveDays) !== null
                    ? ["totalActiveDays"]
                    : [])
            ],
            rating: numberOrNull(stats.rating),
            globalRank: numberOrNull(stats.globalRank),
            countryRank: numberOrNull(stats.countryRank),
            accuracy,
            maxRating: numberOrNull(stats.maxRating),
            rank: stats.rank || null,
            maxRank: stats.maxRank || null,

            problemsSolved: nonNegative(
                stats.problemsSolved ?? 0,
                "problemsSolved"
            ),

            easyProblemsSolved: nonNegative(
                stats.easyProblemsSolved,
                "easyProblemsSolved"
            ),

            mediumProblemsSolved: nonNegative(
                stats.mediumProblemsSolved,
                "mediumProblemsSolved"
            ),

            hardProblemsSolved: nonNegative(
                stats.hardProblemsSolved,
                "hardProblemsSolved"
            ),
            submissionStatsAvailable,
            difficultyStatsAvailable,

            topicStats: Array.isArray(stats.topicStats)
                ? stats.topicStats
                    .filter(item => item && typeof item.name === "string" && typeof item.slug === "string")
                    .map(item => ({
                        name: item.name.slice(0, 100),
                        slug: item.slug.slice(0, 100),
                        solved: nonNegative(item.solved ?? 0, "topic solved"),
                        level: ["advanced", "intermediate", "fundamental"].includes(item.level)
                            ? item.level
                            : "unknown"
                    }))
                : [],
            activityCalendar: activityCalendar
                ? {
                    streak: nonNegative(stats.activityCalendar.streak ?? 0, "activityCalendar streak") || 0,
                    totalActiveDays: nonNegative(
                        stats.activityCalendar.totalActiveDays ?? 0,
                        "activityCalendar totalActiveDays"
                    ) || 0,
                    days: Array.isArray(stats.activityCalendar.days)
                        ? stats.activityCalendar.days
                            .filter(item => item && typeof item.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(item.date))
                            .map(item => ({
                                date: item.date,
                                count: nonNegative(item.count ?? 0, "activityCalendar day count") || 0
                            }))
                        : []
                }
                : null,
            contestsParticipated: nonNegative(
                stats.contestsParticipated ?? 0,
                "contestsParticipated"
            ),

            totalSubmissions: submissionStatsAvailable
                ? nonNegative(stats.totalSubmissions, "totalSubmissions")
                : null,

            acceptedSubmissions: submissionStatsAvailable
                ? nonNegative(stats.acceptedSubmissions, "acceptedSubmissions")
                : null
        },

        ratingHistory: [],
        fetchedAt: raw.fetchedAt ? new Date(raw.fetchedAt) : new Date()
    };

    if (profile.stats.rating !== null &&
        profile.stats.maxRating !== null &&
        profile.stats.rating < 0) {
        throw new Error("Invalid rating");
    }

    if (profile.stats.acceptedSubmissions !== null &&
        profile.stats.totalSubmissions !== null &&
        profile.stats.acceptedSubmissions > profile.stats.totalSubmissions) {
        throw new Error("Accepted submissions cannot exceed total submissions");
    }

    if (profile.stats.problemsSolved !== null &&
        !Number.isFinite(profile.stats.problemsSolved)) {
        throw new Error("Invalid problems solved count");
    }

    if (Array.isArray(raw.ratingHistory)) {
        profile.ratingHistory = raw.ratingHistory.map((item, index) => {
            if (!item.contestId || !item.date) {
                throw new Error(`Invalid rating history entry at index ${index}`);
            }

            const date = new Date(item.date);

            if (Number.isNaN(date.getTime())) {
                throw new Error(`Invalid contest date at index ${index}`);
            }

            return {
                contestId: String(item.contestId),
                contestName: item.contestName || "",
                rank: numberOrNull(item.rank),
                oldRating: numberOrNull(item.oldRating),
                newRating: numberOrNull(item.newRating),
                date
            };
        });
    }

    return profile;
}

module.exports = { normalizeProfile };

