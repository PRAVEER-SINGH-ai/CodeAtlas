function findNestedUserPayload(obj, depth = 0) {
    if (!obj || typeof obj !== "object" || depth > 8) return null;

    if (
        Object.prototype.hasOwnProperty.call(obj, "userInfo") ||
        Object.prototype.hasOwnProperty.call(obj, "total_problems_solved") ||
        Object.prototype.hasOwnProperty.call(obj, "coding_score") ||
        (obj.mentor && obj.articleCount)
    ) {
        return obj;
    }

    for (const value of Object.values(obj)) {
        if (value && typeof value === "object") {
            const found = findNestedUserPayload(value, depth + 1);
            if (found) return found;
        }
    }

    return null;
}

function extractProfilePageProps(source) {
    const nextDataMatch = source.match(
        /<script[^>]*id=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i
    );
    if (nextDataMatch) {
        try {
            const nextData = JSON.parse(nextDataMatch[1]);
            return nextData?.props?.pageProps || {};
        } catch {
            const error = new Error("GeeksforGeeks profile returned invalid metadata");
            error.status = 502;
            throw error;
        }
    }

    const chunks = [...source.matchAll(
        /self\.__next_f\.push\(\[1,("(?:\\.|[^"\\])*")\]\)/g
    )];
    if (!chunks.length) return null;

    const flightData = chunks.map(chunk => {
        try {
            return JSON.parse(chunk[1]);
        } catch {
            const error = new Error("GeeksforGeeks profile returned invalid page data");
            error.status = 502;
            throw error;
        }
    }).join("");
    const profileLine = flightData.split(/\r?\n/)
        .find(line => line.includes('"mentor"') && line.includes('"articleCount"'));
    if (!profileLine) return null;

    const separator = profileLine.indexOf(":");
    if (separator < 0) return null;
    try {
        const pagePayload = JSON.parse(profileLine.slice(separator + 1));
        return Array.isArray(pagePayload) ? pagePayload[3] || null : null;
    } catch {
        const error = new Error("GeeksforGeeks profile data could not be decoded");
        error.status = 502;
        throw error;
    }
}

function parseGfgProfileHtml(html, handle) {
    const source = String(html || "");
    const pageProps = extractProfilePageProps(source);
    if (!pageProps) {
        const error = new Error(`GeeksforGeeks profile "${handle}" could not be parsed`);
        error.status = /profile not found|page not found|404/i.test(source) ? 404 : 502;
        throw error;
    }

    const payload = findNestedUserPayload(pageProps) || pageProps;
    const info = payload.articleCount || payload.userInfo || payload.userData || payload;
    const mentor = payload.mentor || {};
    const resolvedHandle = info?.handle ||
        info?.userHandle ||
        pageProps?.userHandle ||
        payload.username ||
        mentor.handle ||
        handle;
    const hasProfileData = Boolean(
        payload.mentor ||
        payload.userInfo ||
        payload.userData ||
        info?.handle ||
        info?.userHandle ||
        info?.name ||
        info?.full_name
    );
    if (!hasProfileData) {
        const error = new Error(`GeeksforGeeks username "${handle}" was not found`);
        error.status = 404;
        throw error;
    }

    const totalSolved = Number(
        info.total_problems_solved ??
        info.totalProblemsSolved ??
        payload.total_problems_solved ??
        0
    ) || 0;

    const contestRating = Number(
        info.contest_rating ??
        info.rating ??
        payload.contest_rating
    );
    const codingScore = Number(
        info.coding_score ??
        info.score ??
        payload.coding_score
    );

    const rating = Number.isFinite(contestRating) && contestRating > 0
        ? contestRating
        : (Number.isFinite(codingScore) && codingScore > 0 ? codingScore : null);

    const easySolved =
        (Number(info.school_problems_solved || info.School || 0)) +
        (Number(info.basic_problems_solved || info.Basic || 0)) +
        (Number(info.easy_problems_solved || info.Easy || 0));
    const mediumSolved = Number(info.medium_problems_solved || info.Medium || 0);
    const hardSolved = Number(info.hard_problems_solved || info.Hard || 0);

    const plainText = source.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

    return {
        platform: "geeksforgeeks",
        handle: String(resolvedHandle).trim(),
        profileUrl: `https://www.geeksforgeeks.org/user/${encodeURIComponent(String(resolvedHandle).trim())}/`,

        identity: {
            name: info.name || info.full_name || mentor.name || String(resolvedHandle),
            country: info.country || mentor.country || null,
            organization: info.institute_name || info.school || null,
            avatar: info.profile_image_url || info.avatar || mentor.profile_image_url || null
        },

        verificationFields: [
            info.name,
            info.full_name,
            info.bio,
            info.about,
            info.institute_name,
            info.designation,
            mentor.name,
            mentor.bio,
            plainText
        ].filter(Boolean),

        stats: {
            rating,
            maxRating: rating,
            rank: info.institute_rank ? `#${info.institute_rank} Institute` : null,
            maxRank: null,
            problemsSolved: totalSolved,
            easyProblemsSolved: easySolved,
            mediumProblemsSolved: mediumSolved,
            hardProblemsSolved: hardSolved,
            contestsParticipated: Number(info.total_contests_participated || 0) || 0,
            totalSubmissions: totalSolved,
            acceptedSubmissions: totalSolved
        },

        ratingHistory: [],
        fetchedAt: new Date()
    };
}

async function fetchProfile(handle) {
    if (!handle || typeof handle !== "string") {
        throw new Error("A valid GeeksforGeeks handle is required");
    }

    const cleanHandle = handle.trim();
    const url = `https://www.geeksforgeeks.org/user/${encodeURIComponent(cleanHandle)}/`;

    const response = await fetch(url, {
        signal: AbortSignal.timeout(15000),
        headers: {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8"
        }
    });

    if (response.status === 404) {
        const error = new Error(`GeeksforGeeks username "${cleanHandle}" was not found`);
        error.status = 404;
        throw error;
    }

    if (!response.ok) {
        const error = new Error(`GeeksforGeeks returned HTTP ${response.status}`);
        error.status = response.status === 429 ? 429 : 502;
        throw error;
    }

    const html = await response.text();
    const profile = parseGfgProfileHtml(html, cleanHandle);
    profile.profileUrl = response.url;
    return profile;
}

module.exports = { fetchProfile, parseGfgProfileHtml };
