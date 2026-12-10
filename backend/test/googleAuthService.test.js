const test = require("node:test");
const assert = require("node:assert/strict");
const { OAuth2Client } = require("google-auth-library");
const {
    isGoogleAuthConfigured,
    verifyGoogleCredential
} = require("../src/services/googleAuthService");

const originalClientId = process.env.GOOGLE_CLIENT_ID;
const originalVerifyIdToken = OAuth2Client.prototype.verifyIdToken;

function restore() {
    OAuth2Client.prototype.verifyIdToken = originalVerifyIdToken;
    if (originalClientId === undefined) {
        delete process.env.GOOGLE_CLIENT_ID;
    } else {
        process.env.GOOGLE_CLIENT_ID = originalClientId;
    }
}

test("Google authentication configuration requires a client ID", () => {
    try {
        delete process.env.GOOGLE_CLIENT_ID;
        assert.equal(isGoogleAuthConfigured(), false);
        process.env.GOOGLE_CLIENT_ID = "client-id.apps.googleusercontent.com";
        assert.equal(isGoogleAuthConfigured(), true);
    } finally {
        restore();
    }
});

test("Google credential verification returns normalized verified identity", async () => {
    process.env.GOOGLE_CLIENT_ID = "client-id.apps.googleusercontent.com";
    let verificationOptions;
    OAuth2Client.prototype.verifyIdToken = async options => {
        verificationOptions = options;
        return {
            getPayload: () => ({
                sub: "google-subject",
                email: "Person@Example.com",
                email_verified: true,
                name: "Person Example"
            })
        };
    };

    try {
        const identity = await verifyGoogleCredential("signed-id-token");
        assert.deepEqual(identity, {
            googleId: "google-subject",
            email: "person@example.com",
            name: "Person Example"
        });
        assert.equal(verificationOptions.idToken, "signed-id-token");
        assert.equal(
            verificationOptions.audience,
            "client-id.apps.googleusercontent.com"
        );
    } finally {
        restore();
    }
});

test("Google credential without a verified email is rejected", async () => {
    process.env.GOOGLE_CLIENT_ID = "client-id.apps.googleusercontent.com";
    OAuth2Client.prototype.verifyIdToken = async () => ({
        getPayload: () => ({
            sub: "google-subject",
            email: "person@example.com",
            email_verified: false
        })
    });

    try {
        await assert.rejects(
            verifyGoogleCredential("signed-id-token"),
            /verified identity/
        );
    } finally {
        restore();
    }
});
