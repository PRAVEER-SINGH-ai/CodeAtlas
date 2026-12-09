const BASE_URL = "https://codeforces.com/api";
const { buildActivityCalendarFromUnixSeconds } = require("../activityCalendar");

async function apiRequest(endpoint, params) {
    const query = new URLSearchParams(params).toString();

    const response = await fetch(`${BASE_URL}/${endpoint}?${query}`, {
        signal: AbortSignal.timeout(15000),
        headers: {
            "User-Agent": "CodeAtlas/1.0"
        }
    });

    if (!response.ok) {
        const error = new Error(`Codeforces API returned HTTP ${response.status}`);
        error.status = response.status === 400 ? 404 : response.status === 429 ? 429 : 502;
        throw error;
    }

    const data = await response.json();

    if (data.status !== "OK") {
        const msg = data.comment || "Codeforces API request failed";
        const error = new Error(msg);
        if (/not found/i.test(msg)) error.status = 404;
        throw error;
    }

    return data.result;
}

async function fetchProfile(handle) {
    if (!handle || typeof handle !== "string") {
        throw new Error("A valid Codeforces handle is required");
    }

    const cleanHandle = handle.trim();

    const users = await apiRequest("user.info", { handles: cleanHandle });

    if (!users.length) {
        const err = new Error(`Codeforces user "${cleanHandle}" not found`);
        err.status = 404;
        throw err;
    }

    const user = users[0];

    const [ratingsResult, submissionsResult] = await Promise.allSettled([
        apiRequest("user.rating", { handle: user.handle }),
        apiRequest("user.status", { handle: user.handle, from: 1, count: 10000 })
    ]);

    const ratings = ratingsResult.status === "fulfilled" && Array.isArray(ratingsResult.value)
        ? ratingsResult.value
        : [];
    const submissions = submissionsResult.status === "fulfilled" && Array.isArray(submissionsResult.value)
        ? submissionsResult.value
        : [];

    // Count unique problems with an accepted submission.
    const solvedProblems = new Set();
    const solvedByTopic = new Map();

    for (const submission of submissions) {
        if (submission.verdict === "OK" && submission.problem) {
            const problem = submission.problem;
            const problemId = `${problem.contestId || "gym"}-${problem.index || problem.name}`;
            solvedProblems.add(problemId);

            for (const tag of Array.isArray(problem.tags) ? problem.tags : []) {
                if (typeof tag !== "string" || !tag.trim()) continue;
                const name = tag.trim();
                const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
                if (!slug) continue;

                if (!solvedByTopic.has(slug)) {
                    solvedByTopic.set(slug, { name, problems: new Set() });
                }
                solvedByTopic.get(slug).problems.add(problemId);
            }
        }
    }
    const topicStats = [...solvedByTopic.entries()]
        .map(([slug, topic]) => ({
            name: topic.name,
            slug,
            solved: topic.problems.size,
            level: "unknown"
        }))
        .sort((a, b) => b.solved - a.solved || a.name.localeCompare(b.name));

    const latestRating = ratings.length
        ? ratings[ratings.length - 1].newRating
        : (Number.isFinite(Number(user.rating)) ? Number(user.rating) : null);

    const maxRating = Number.isFinite(Number(user.maxRating))
        ? Number(user.maxRating)
        : latestRating;

    return {
        platform: "codeforces",
        handle: user.handle,
        profileUrl: `https://codeforces.com/profile/${encodeURIComponent(user.handle)}`,

        identity: {
            name: user.firstName && user.lastName
                ? `${user.firstName} ${user.lastName}`
                : (user.firstName || user.lastName || null),
            country: user.country || null,
            organization: user.organization || null,
            avatar: user.titlePhoto || null
        },

        verificationFields: [
            user.firstName,
            user.lastName,
            user.organization,
            user.city
        ].filter(Boolean),

        stats: {
            rating: latestRating,
            maxRating,
            rank: user.rank || null,
            maxRank: user.maxRank || null,
            problemsSolved: solvedProblems.size,
            topicStats,
            activityCalendar: buildActivityCalendarFromUnixSeconds(
                submissions.map(item => item.creationTimeSeconds)
            ),
            contestsParticipated: ratings.length,
            totalSubmissions: submissions.length,
            acceptedSubmissions: submissions.filter(
                item => item.verdict === "OK"
            ).length
        },

        ratingHistory: ratings
            .filter(item => item && item.contestId && item.ratingUpdateTimeSeconds)
            .map(item => ({
                contestId: String(item.contestId),
                contestName: item.contestName || "",
                rank: Number(item.rank) || null,
                oldRating: Number.isFinite(Number(item.oldRating)) ? Number(item.oldRating) : null,
                newRating: Number.isFinite(Number(item.newRating)) ? Number(item.newRating) : null,
                date: new Date(Number(item.ratingUpdateTimeSeconds) * 1000)
            })),

        fetchedAt: new Date()
    };
}

module.exports = { fetchProfile };
