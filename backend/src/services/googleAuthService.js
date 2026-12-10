const { OAuth2Client } = require("google-auth-library");

const googleClient = new OAuth2Client();

function isGoogleAuthConfigured() {
    return Boolean(process.env.GOOGLE_CLIENT_ID);
}

async function verifyGoogleCredential(credential) {
    if (!isGoogleAuthConfigured()) {
        throw new Error("Google sign-in is not configured.");
    }

    const ticket = await googleClient.verifyIdToken({
        idToken: credential,
        audience: process.env.GOOGLE_CLIENT_ID
    });
    const payload = ticket.getPayload();

    if (
        !payload ||
        typeof payload.sub !== "string" ||
        typeof payload.email !== "string" ||
        payload.email_verified !== true
    ) {
        throw new Error("Google credential does not contain a verified identity.");
    }

    const email = payload.email.trim().toLowerCase();
    if (
        email.length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
        throw new Error("Google credential contains an invalid email address.");
    }

    const fallbackName = email.split("@")[0];
    const profileName = typeof payload.name === "string"
        ? payload.name.trim()
        : "";
    const name = profileName.length >= 2
        ? profileName
        : fallbackName.length >= 2 ? fallbackName : "Google User";

    return {
        googleId: payload.sub,
        email,
        name
    };
}

module.exports = {
    isGoogleAuthConfigured,
    verifyGoogleCredential
};
