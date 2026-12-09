const { buildActivityCalendarFromUnixSeconds } = require("../activityCalendar");

function decodeHtml(value) {
    return String(value || "")
        .replace(/&amp;/g, "&")
        .replace(/&quot;/g, '"')
        .replace(/&#39;|&apos;/g, "'")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&nbsp;/g, " ");
}

function stripTags(value) {
    return decodeHtml(String(value || "").replace(/<[^>]*>/g, " "))
        .replace(/\s+/g, " ")
        .trim();
}

function extractTableValue(html, labelRegex) {
    const match = String(html || "").match(
        new RegExp(`<th[^>]*>\\s*${labelRegex}\\s*<\\/th>\\s*<td[^>]*>([\\s\\S]*?)<\\/td>`, "i")
    );
    return match ? stripTags(match[1]) : null;
}

function parseAtCoderProfileHtml(html, handle) {
    const source = String(html || "");

    const titleHandle = source.match(/class=["'][^"']*username[^"']*["'][^>]*>([\s\S]*?)<\/a>/i);
    const resolvedHandle = titleHandle ? stripTags(titleHandle[1]) : handle;

    const ratingRaw = extractTableValue(source, "Rating");
    const highestRaw = extractTableValue(source, "Highest\\s+Rating");
    const rankRaw = extractTableValue(source, "Rank");
    const matchesRaw = extractTableValue(source, "Rated\\s+Matches");
    const affiliation = extractTableValue(source, "Affiliation");
    const country = extractTableValue(source, "Country\\/Region");

    const parseFirstInt = value => {
        if (!value) return null;
        const m = String(value).match(/\d+/);
        return m ? Number(m[0]) : null;
    };

    const avatarMatch = source.match(/class=["'][^"']*avatar[^"']*["'][^>]*src=["']([^"']+)["']/i);

    return {
        handle: resolvedHandle || handle,
        rating: parseFirstInt(ratingRaw),
        maxRating: parseFirstInt(highestRaw),
        rank: rankRaw ? rankRaw.replace(/\s+/g, " ") : null,
        ratedMatches: parseFirstInt(matchesRaw),
        affiliation: affiliation || null,
        country: country || null,
        avatar: avatarMatch ? avatarMatch[1] : null,
        pageText: stripTags(source)
    };
}

function parseAtCoderHistoryJson(history) {
    if (!Array.isArray(history)) return [];

    return history
        .filter(item => item && item.EndTime && (item.ContestScreenName || item.ContestName))
        .map(item => {
            const newRating = Number(item.NewRating);
            const oldRating = Number(item.OldRating);
            const place = Number(item.Place);
            const date = new Date(item.EndTime);
            if (Number.isNaN(date.getTime())) return null;

            return {
                contestId: String(item.ContestScreenName || item.ContestName),
                contestName: String(item.ContestName || item.ContestScreenName || ""),
                rank: Number.isFinite(place) && place > 0 ? place : null,
                oldRating: Number.isFinite(oldRating) ? oldRating : null,
                newRating: Number.isFinite(newRating) ? newRating : null,
                date
            };
        })
        .filter(Boolean)
        .sort((a, b) => a.date - b.date);
}

async function fetchRecentSubmissions(handle) {
    const fromSecond = Math.floor(Date.now() / 1000) - 365 * 24 * 60 * 60;
    const pageSize = 500;
    const maxPages = 10;
    const submissions = [];
    let cursor = fromSecond;

    for (let page = 0; page < maxPages; page += 1) {
        const response = await fetch(
            `https://kenkoooo.com/atcoder/atcoder-api/v3/user/submissions?user=${encodeURIComponent(handle)}&from_second=${cursor}`,
            {
                signal: AbortSignal.timeout(10000),
                headers: { "User-Agent": "CodeAtlas/1.0", "Accept": "application/json" }
            }
        );

        if (!response.ok) {
            const error = new Error(`AtCoder submissions API returned HTTP ${response.status}`);
            error.status = response.status === 429 ? 429 : 502;
            throw error;
        }

        const batch = await response.json();
        if (!Array.isArray(batch)) {
            throw new Error("AtCoder submissions API returned invalid data");
        }
        submissions.push(...batch);

        if (batch.length < pageSize || page === maxPages - 1) break;

        const lastSubmissionSecond = Number(batch[batch.length - 1]?.epoch_second);
        if (!Number.isFinite(lastSubmissionSecond) || lastSubmissionSecond < cursor) {
            throw new Error("AtCoder submissions API returned an invalid timestamp");
        }
        cursor = lastSubmissionSecond + 1;
    }

    return submissions;
}

async function fetchProfile(handle) {
    if (!handle || typeof handle !== "string") {
        throw new Error("A valid AtCoder handle is required");
    }

    const cleanHandle = handle.trim();
    const headers = {
        "User-Agent": "CodeAtlas/1.0",
        "Accept": "text/html,application/json"
    };

    const profileRes = await fetch(`https://atcoder.jp/users/${encodeURIComponent(cleanHandle)}`, {
        signal: AbortSignal.timeout(15000),
        headers
    });

    if (profileRes.status === 404) {
        const error = new Error(`AtCoder username "${cleanHandle}" was not found`);
        error.status = 404;
        throw error;
    }

    if (!profileRes.ok) {
        const error = new Error(`AtCoder returned HTTP ${profileRes.status}`);
        error.status = profileRes.status === 429 ? 429 : 502;
        throw error;
    }

    const html = await profileRes.text();
    const parsedProfile = parseAtCoderProfileHtml(html, cleanHandle);

    const [historyResult, acRankResult, submissionsResult] = await Promise.allSettled([
        fetch(`https://atcoder.jp/users/${encodeURIComponent(cleanHandle)}/history/json`, {
            signal: AbortSignal.timeout(12000),
            headers: { "User-Agent": "CodeAtlas/1.0", "Accept": "application/json" }
        }).then(r => (r.ok ? r.json() : [])),
        fetch(`https://kenkoooo.com/atcoder/atcoder-api/v3/user/ac_rank?user=${encodeURIComponent(cleanHandle)}`, {
            signal: AbortSignal.timeout(10000),
            headers: { "User-Agent": "CodeAtlas/1.0", "Accept": "application/json" }
        }).then(r => (r.ok ? r.json() : null)),
        fetchRecentSubmissions(cleanHandle)
    ]);

    const ratingHistory = historyResult.status === "fulfilled"
        ? parseAtCoderHistoryJson(historyResult.value)
        : [];

    const acCount = acRankResult.status === "fulfilled" && acRankResult.value
        ? Math.max(0, Number(acRankResult.value.count) || 0)
        : 0;
    const activityCalendar = submissionsResult.status === "fulfilled"
        ? buildActivityCalendarFromUnixSeconds(
            submissionsResult.value.map(item => item.epoch_second)
        )
        : null;

    const latestHistoryRating = ratingHistory.length
        ? ratingHistory[ratingHistory.length - 1].newRating
        : null;
    const maxHistoryRating = ratingHistory.length
        ? Math.max(...ratingHistory.map(r => Number(r.newRating) || 0))
        : null;

    const rating = parsedProfile.rating ?? latestHistoryRating;
    const maxRating = parsedProfile.maxRating ?? maxHistoryRating ?? rating;

    return {
        platform: "atcoder",
        handle: parsedProfile.handle || cleanHandle,
        profileUrl: `https://atcoder.jp/users/${encodeURIComponent(parsedProfile.handle || cleanHandle)}`,

        identity: {
            name: parsedProfile.handle || cleanHandle,
            country: parsedProfile.country,
            organization: parsedProfile.affiliation,
            avatar: parsedProfile.avatar
        },

        verificationFields: [
            parsedProfile.affiliation,
            parsedProfile.pageText
        ].filter(Boolean),

        stats: {
            rating,
            maxRating,
            rank: parsedProfile.rank,
            maxRank: null,
            problemsSolved: acCount,
            activityCalendar,
            contestsParticipated: parsedProfile.ratedMatches ?? ratingHistory.length,
            totalSubmissions: acCount,
            acceptedSubmissions: acCount
        },

        ratingHistory,
        fetchedAt: new Date()
    };
}

module.exports = {
    fetchProfile,
    parseAtCoderProfileHtml,
    parseAtCoderHistoryJson
};
