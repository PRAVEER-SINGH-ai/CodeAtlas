const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const { OAuth2Client } = require("google-auth-library");
const User = require("../src/models/User");
const { googleLogin } = require("../src/controllers/authController");

const originalEnv = {
    GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
    JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET
};
const originalFindOne = User.findOne;
const originalSave = User.prototype.save;
const originalVerifyIdToken = OAuth2Client.prototype.verifyIdToken;

function configureMocks(findOne) {
    process.env.GOOGLE_CLIENT_ID = "client-id.apps.googleusercontent.com";
    process.env.JWT_ACCESS_SECRET = "unit_test_jwt_secret";
    Object.defineProperty(mongoose.connection, "readyState", {
        configurable: true,
        value: 1
    });
    User.findOne = findOne;
    OAuth2Client.prototype.verifyIdToken = async () => ({
        getPayload: () => ({
            sub: "google-subject",
            email: "person@example.com",
            email_verified: true,
            name: "Person Example"
        })
    });
}

function restoreMocks() {
    User.findOne = originalFindOne;
    User.prototype.save = originalSave;
    OAuth2Client.prototype.verifyIdToken = originalVerifyIdToken;
    delete mongoose.connection.readyState;

    for (const [key, value] of Object.entries(originalEnv)) {
        if (value === undefined) {
            delete process.env[key];
        } else {
            process.env[key] = value;
        }
    }
}

function responseRecorder() {
    return {
        statusCode: 200,
        body: null,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(body) {
            this.body = body;
            return this;
        }
    };
}

async function callGoogleLogin(body) {
    const res = responseRecorder();
    let nextError;
    await googleLogin({ body }, res, error => {
        nextError = error;
    });
    assert.equal(nextError, undefined);
    return res;
}

function findOneReturning(value) {
    return () => ({
        select: async () => value
    });
}

test("Google sign-in requests a username for a new account", async () => {
    configureMocks(findOneReturning(null));

    try {
        const res = await callGoogleLogin({ credential: "signed-token" });
        assert.equal(res.statusCode, 400);
        assert.equal(res.body.requiresUsername, true);
    } finally {
        restoreMocks();
    }
});

test("Google sign-in links existing verified email without changing admin role", async () => {
    const user = {
        _id: new mongoose.Types.ObjectId(),
        email: "person@example.com",
        username: "admin_user",
        name: "Existing Admin",
        role: "admin",
        isEmailVerified: true,
        googleId: undefined,
        save: async function save() {}
    };
    User.prototype.save = async function save() {};
    User.findOne = query => ({
        select: async () => query.googleId ? null : user
    });
    configureMocks(User.findOne);

    try {
        const res = await callGoogleLogin({ credential: "signed-token" });
        assert.equal(res.statusCode, 200);
        assert.equal(res.body.user.role, "admin");
        assert.equal(user.googleId, "google-subject");
        assert.equal(user.isEmailVerified, true);
    } finally {
        restoreMocks();
    }
});

test("new Google accounts are created as regular users", async () => {
    User.findOne = findOneReturning(null);
    User.prototype.save = async function save() {};
    configureMocks(User.findOne);

    try {
        const res = await callGoogleLogin({
            credential: "signed-token",
            username: "person_dev"
        });
        assert.equal(res.statusCode, 201);
        assert.equal(res.body.user.role, "user");
        assert.equal(res.body.user.username, "person_dev");
        assert.equal(res.body.user.isEmailVerified, true);
    } finally {
        restoreMocks();
    }
});
