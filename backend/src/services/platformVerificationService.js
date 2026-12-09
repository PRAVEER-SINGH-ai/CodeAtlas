const { getPublicProfile: getLeetCodeProfile } = require("./leetcodeVerificationService");
const { getAdapter } = require("./platformRegistry");

const VERIFICATION_INSTRUCTIONS = {
    leetcode: "Add this exact code to your public LeetCode profile About Me section, then return and verify.",
    codeforces: "Add this exact code to your Codeforces First Name, Last Name, or Organization (Settings -> Social), then return and verify.",
    codechef: "Add this exact code to your CodeChef profile Name, About Me, or Institution, then return and verify.",
    atcoder: "Add this exact code to your AtCoder profile Affiliation (Account Settings), then return and verify.",
    geeksforgeeks: "Add this exact code to your GeeksforGeeks profile Name, Bio, or Institution, then return and verify."
};

function getVerificationInstructions(platform) {
    return (
        VERIFICATION_INSTRUCTIONS[String(platform || "").toLowerCase()] ||
        "Add this exact code to your public profile bio or name, then return and verify."
    );
}

async function verifyPlatformOwnership(platform, handle, code) {
    const normalizedPlatform = String(platform || "").toLowerCase().trim();
    const cleanCode = String(code || "").trim();

    if (normalizedPlatform === "leetcode") {
        const profile = await getLeetCodeProfile(handle);

        if (!profile) {
            const error = new Error("LeetCode profile not found. Check your username.");
            error.status = 404;
            throw error;
        }

        if (profile.username.toLowerCase() !== handle.toLowerCase()) {
            const error = new Error("The returned LeetCode username does not match.");
            error.status = 400;
            throw error;
        }

        if (!String(profile.aboutMe || "").includes(cleanCode)) {
            const error = new Error(
                "Verification code was not found in the public LeetCode About Me section. Save your profile changes and try again."
            );
            error.status = 400;
            throw error;
        }

        return { verified: true, handle: profile.username };
    }

    const adapter = getAdapter(normalizedPlatform);
    const profile = await adapter.fetchProfile(handle);

    if (!profile) {
        const error = new Error(`Public ${normalizedPlatform} profile not found. Check your handle.`);
        error.status = 404;
        throw error;
    }

    const haystack = [
        ...(Array.isArray(profile.verificationFields) ? profile.verificationFields : []),
        profile.identity?.name,
        profile.identity?.organization
    ]
        .filter(Boolean)
        .map(item => String(item))
        .join("\n");

    if (!haystack.includes(cleanCode)) {
        const error = new Error(
            `Verification code was not found on your public ${normalizedPlatform} profile. Save your profile changes and try again.`
        );
        error.status = 400;
        throw error;
    }

    return { verified: true, handle: profile.handle || handle };
}

module.exports = {
    getVerificationInstructions,
    verifyPlatformOwnership
};
