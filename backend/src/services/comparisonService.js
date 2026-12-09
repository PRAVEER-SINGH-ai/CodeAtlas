const { getAdapter } = require("./platformRegistry");
const { normalizeProfile } = require("./normalizationService");

const validPlatforms = [
    "codeforces",
    "leetcode",
    "codechef",
    "atcoder",
    "geeksforgeeks"
];

function compareMetric(profiles, metric, label) {
    const values = profiles.map(profile => ({
        handle: profile.handle,
        platform: profile.platform,
        value: profile.stats[metric]
    }));

    const available = values.filter(item =>
        typeof item.value === "number" && Number.isFinite(item.value)
    );

    if (available.length < 2) {
        return {
            metric,
            label,
            comparable: false,
            message: "Insufficient data"
        };
    }

    const highest = Math.max(...available.map(item => item.value));
    const lowest = Math.min(...available.map(item => item.value));

    return {
        metric,
        label,
        comparable: true,
        values,
        highest,
        lowest,
        difference: highest - lowest,
        leaders: available
            .filter(item => item.value === highest)
            .map(item => item.handle)
    };
}

function compareTopicStats(profiles) {
    const topicProfiles = profiles.map(profile => {
        const topics = new Map();

        for (const topic of Array.isArray(profile.topicStats) ? profile.topicStats : []) {
            if (!topic || typeof topic.slug !== "string" || !topic.slug.trim()) continue;
            const solved = Number(topic.solved);
            if (!Number.isFinite(solved) || solved < 0) continue;

            const slug = topic.slug.trim().toLowerCase();
            const current = topics.get(slug);
            if (!current || solved > current.solved) {
                topics.set(slug, {
                    slug,
                    name: String(topic.name || topic.slug).trim(),
                    solved
                });
            }
        }

        return {
            handle: profile.handle,
            platform: profile.platform,
            available: topics.size > 0,
            topics
        };
    });

    const slugs = [...new Set(
        topicProfiles.flatMap(profile => [...profile.topics.keys()])
    )];
    if (!slugs.length) return null;

    const metrics = slugs.map(slug => {
        const topic = topicProfiles.find(profile => profile.topics.has(slug)).topics.get(slug);
        const values = topicProfiles.map(profile => ({
            handle: profile.handle,
            platform: profile.platform,
            value: profile.available ? profile.topics.get(slug)?.solved ?? 0 : null
        }));
        const availableValues = values
            .map(item => item.value)
            .filter(value => typeof value === "number");
        const highest = Math.max(...availableValues);
        const lowest = Math.min(...availableValues);

        return {
            slug,
            name: topic.name,
            values,
            comparable: availableValues.length >= 2,
            highest,
            lowest,
            difference: availableValues.length >= 2 ? highest - lowest : null,
            leaders: values
                .filter(item => item.value !== null && item.value === highest)
                .map(item => item.handle)
        };
    }).sort((a, b) => (b.difference ?? -1) - (a.difference ?? -1) || a.name.localeCompare(b.name));

    return {
        profiles: topicProfiles.map(({ handle, platform }) => ({ handle, platform })),
        metrics,
        summary: {
            topicsCompared: metrics.length,
            sharedTopics: metrics.filter(metric =>
                metric.values.every(item => typeof item.value === "number" && item.value > 0)
            ).length,
            topicsSolved: topicProfiles.map(profile => ({
                handle: profile.handle,
                count: profile.available
                    ? [...profile.topics.values()].filter(topic => topic.solved > 0).length
                    : null
            })),
            taggedSolves: topicProfiles.map(profile => ({
                handle: profile.handle,
                count: profile.available
                    ? [...profile.topics.values()].reduce((sum, topic) => sum + topic.solved, 0)
                    : null
            }))
        },
        note: "Topic-tag counts can overlap because one solved problem may have multiple tags. Counts show coverage, not skill, and reflect the topic data available from each platform."
    };
}

function buildComparison(profiles) {
    const samePlatform = profiles.every(
        profile => profile.platform === profiles[0].platform
    );

    const metrics = [
        compareMetric(profiles, "problemsSolved", "Problems solved"),
        compareMetric(profiles, "contestsParticipated", "Contests participated"),
        compareMetric(profiles, "totalSubmissions", "Total submissions"),
        compareMetric(profiles, "acceptedSubmissions", "Accepted submissions")
    ];

    const accuracyValues = profiles.map(profile => {
        const total = profile.stats.totalSubmissions;
        const accepted = profile.stats.acceptedSubmissions;

        return {
            handle: profile.handle,
            platform: profile.platform,
            value: total > 0 && accepted !== null
                ? Number(((accepted / total) * 100).toFixed(2))
                : null
        };
    });

    const validAccuracy = accuracyValues.filter(
        item => item.value !== null
    );

    const accuracy = {
        metric: "accuracy",
        label: "Submission accuracy (%)",
        comparable: validAccuracy.length >= 2,
        values: accuracyValues
    };

    if (accuracy.comparable) {
        accuracy.highest = Math.max(
            ...validAccuracy.map(item => item.value)
        );
        accuracy.lowest = Math.min(
            ...validAccuracy.map(item => item.value)
        );
    }

    metrics.push(accuracy);

    if (samePlatform && profiles.some(profile => profile.stats.difficultyStatsAvailable)) {
        metrics.push(
            compareMetric(profiles, "easyProblemsSolved", "Easy problems solved"),
            compareMetric(profiles, "mediumProblemsSolved", "Medium problems solved"),
            compareMetric(profiles, "hardProblemsSolved", "Hard problems solved")
        );
    }

    if (samePlatform && profiles[0].platform === "leetcode") {
        metrics.push(
            compareMetric(
                profiles.map(profile => ({
                    ...profile,
                    stats: { currentStreak: profile.stats.activityCalendar?.streak }
                })),
                "currentStreak",
                "Current active streak (days)"
            ),
            compareMetric(
                profiles.map(profile => ({
                    ...profile,
                    stats: { totalActiveDays: profile.stats.activityCalendar?.totalActiveDays }
                })),
                "totalActiveDays",
                "Total active days"
            )
        );
    }

    // Ratings are compared only within the same platform.
    if (samePlatform) {
        metrics.push(
            compareMetric(profiles, "rating", "Current rating"),
            compareMetric(profiles, "maxRating", "Maximum rating")
        );
    }

    return {
        profiles,
        samePlatform,
        ratingComparisonAvailable: samePlatform,
        topicComparison: samePlatform
            ? compareTopicStats(profiles.map(profile => ({
                handle: profile.handle,
                platform: profile.platform,
                topicStats: profile.stats.topicStats
            })))
            : null,
        metrics,
        note: samePlatform
            ? "Rating comparison is limited to profiles on the same platform."
            : "Cross-platform ratings are not directly comparable. Common metrics are shown separately."
    };
}

async function compareProfiles(requestedProfiles) {
    const results = await Promise.all(
        requestedProfiles.map(async item => {
            try {
                const platform = item.platform.toLowerCase().trim();
                const handle = item.handle.trim();

                if (!validPlatforms.includes(platform)) {
                    throw new Error("Unsupported platform");
                }

                const adapter = getAdapter(platform);
                const raw = await adapter.fetchProfile(handle);

                const normalized = normalizeProfile(
                    raw,
                    platform,
                    handle
                );

                return {
                    success: true,
                    profile: normalized
                };
            } catch (error) {
                return {
                    success: false,
                    platform: item.platform,
                    handle: item.handle,
                    message: error.message
                };
            }
        })
    );

    const successfulProfiles = results
        .filter(item => item.success)
        .map(item => item.profile);

    const failedProfiles = results
        .filter(item => !item.success)
        .map(item => ({
            platform: item.platform,
            handle: item.handle,
            message: item.message
        }));

    if (successfulProfiles.length < 2) {
        const error = new Error(
            "At least two profiles must be fetched successfully"
        );
        error.status = 502;
        error.details = failedProfiles;
        throw error;
    }

    return {
        comparison: buildComparison(successfulProfiles),
        failedProfiles
    };
}

module.exports = {
    compareMetric,
    compareTopicStats,
    buildComparison,
    compareProfiles
};
