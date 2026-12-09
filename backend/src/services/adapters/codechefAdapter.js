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

function parseCodeChefRatingDate(item) {
    if (item.end_date) {
        const d = new Date(item.end_date);
        if (!Number.isNaN(d.getTime())) return d;
    }
    const year = Number(item.getyear);
    const month = Number(item.getmonth);
    const day = Number(item.getday) || 1;
    if (Number.isFinite(year) && Number.isFinite(month) && month >= 1 && month <= 12) {
        const d = new Date(Date.UTC(year, month - 1, day));
        if (!Number.isNaN(d.getTime())) return d;
    }
    return null;
}

function parseCodeChefProfileHtml(html, handle) {
    const source = String(html || "");

    if (
        /The requested page could not be found/i.test(source) ||
        /User not found/i.test(source) ||
        !/class=["'][^"']*user-details-container/i.test(source) && !/rating-number/i.test(source)
    ) {
        const error = new Error(`CodeChef username "${handle}" was not found`);
        error.status = 404;
        throw error;
    }

    const ratingMatch = source.match(/class=["'][^"']*rating-number[^"']*["'][^>]*>\s*(\d+)/i);
    const currentRating = ratingMatch ? Number(ratingMatch[1]) : null;

    const highestMatch = source.match(/Highest\s+Rating\s*:?\s*(\d+)/i);
    const highestRating = highestMatch ? Number(highestMatch[1]) : currentRating;

    const starsMatch = source.match(/class=["'][^"']*rating-star[^"']*["'][^>]*>([\s\S]*?)<\/div>/i);
    const starsCount = starsMatch ? (starsMatch[1].match(/★|&#9733;/g) || []).length : 0;
    const rankLabel = starsCount > 0 ? `${starsCount}★` : null;

    const solvedMatch =
        source.match(/Total\s+Problems\s+Solved\s*:?\s*(\d+)/i) ||
        source.match(/Fully\s+Solved\s*\((\d+)\)/i) ||
        source.match(/Problems\s+Solved[\s\S]{0,120}?>\s*(\d+)\s*</i);
    const problemsSolved = solvedMatch ? Number(solvedMatch[1]) : 0;

    const nameMatch =
        source.match(/<h1[^>]*class=["'][^"']*h2-style[^"']*["'][^>]*>([\s\S]*?)<\/h1>/i) ||
        source.match(/<header[^>]*>\s*<h1[^>]*>([\s\S]*?)<\/h1>/i);
    const name = nameMatch ? stripTags(nameMatch[1]) : handle;

    const countryMatch = source.match(/class=["'][^"']*user-country-name[^"']*["'][^>]*>([\s\S]*?)<\/span>/i);
    const country = countryMatch ? stripTags(countryMatch[1]) : null;

    const institutionMatch = source.match(/Institution\s*:?\s*<\/label>\s*<span[^>]*>([\s\S]*?)<\/span>/i);
    const organization = institutionMatch ? stripTags(institutionMatch[1]) : null;

    const aboutMatch = source.match(/About\s+Me\s*:?\s*<\/label>\s*<span[^>]*>([\s\S]*?)<\/span>/i);
    const aboutMe = aboutMatch ? stripTags(aboutMatch[1]) : "";

    const avatarMatch = source.match(/class=["'][^"']*profileImage[^"']*["'][^>]*src=["']([^"']+)["']/i);
    const avatar = avatarMatch ? avatarMatch[1] : null;

    let allRatings = [];
    const allRatingMatch = source.match(/var\s+all_rating\s*=\s*(\[[\s\S]*?\])\s*;/);
    if (allRatingMatch) {
        try {
            const parsed = JSON.parse(allRatingMatch[1]);
            if (Array.isArray(parsed)) {
                allRatings = parsed;
            }
        } catch {
            allRatings = [];
        }
    }

    let prevRating = null;
    const ratingHistory = [];
    for (const item of allRatings) {
        if (!item || typeof item !== "object") continue;
        const newRating = Number(item.rating ?? item.new_rating);
        const date = parseCodeChefRatingDate(item);
        const contestId = String(item.code || item.contest_code || item.name || "").trim();
        if (!contestId || !date || !Number.isFinite(newRating)) continue;

        ratingHistory.push({
            contestId,
            contestName: String(item.name || contestId).trim(),
            rank: Number.isFinite(Number(item.rank)) ? Number(item.rank) : null,
            oldRating: prevRating,
            newRating,
            date
        });
        prevRating = newRating;
    }

    const derivedRating = Number.isFinite(currentRating)
        ? currentRating
        : (ratingHistory.length ? ratingHistory[ratingHistory.length - 1].newRating : null);

    const derivedMax = Number.isFinite(highestRating)
        ? highestRating
        : (ratingHistory.length ? Math.max(...ratingHistory.map(r => r.newRating)) : derivedRating);

    return {
        platform: "codechef",
        handle,
        profileUrl: `https://www.codechef.com/users/${encodeURIComponent(handle)}`,

        identity: {
            name: name || handle,
            country,
            organization,
            avatar
        },

        verificationFields: [name, aboutMe, organization, stripTags(source)].filter(Boolean),

        stats: {
            rating: derivedRating,
            maxRating: derivedMax,
            rank: rankLabel,
            maxRank: null,
            problemsSolved: Number.isFinite(problemsSolved) ? problemsSolved : 0,
            contestsParticipated: ratingHistory.length,
            totalSubmissions: 0,
            acceptedSubmissions: 0
        },

        ratingHistory,
        fetchedAt: new Date()
    };
}

async function fetchProfile(handle) {
    if (!handle || typeof handle !== "string") {
        throw new Error("A valid CodeChef handle is required");
    }

    const cleanHandle = handle.trim();
    const url = `https://www.codechef.com/users/${encodeURIComponent(cleanHandle)}`;

    const response = await fetch(url, {
        signal: AbortSignal.timeout(15000),
        headers: {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "en-US,en;q=0.9"
        }
    });

    if (response.status === 404) {
        const error = new Error(`CodeChef username "${cleanHandle}" was not found`);
        error.status = 404;
        throw error;
    }

    if (!response.ok) {
        const error = new Error(`CodeChef returned HTTP ${response.status}`);
        error.status = response.status === 429 ? 429 : 502;
        throw error;
    }

    const html = await response.text();
    return parseCodeChefProfileHtml(html, cleanHandle);
}

module.exports = { fetchProfile, parseCodeChefProfileHtml };
