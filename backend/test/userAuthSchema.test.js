const test = require("node:test");
const assert = require("node:assert/strict");
const User = require("../src/models/User");

test("Google-authenticated users need no local password and default to user role", async () => {
    const user = new User({
        name: "CodeAtlas User",
        username: "codeatlas_user",
        email: "person@example.com",
        googleId: "google-subject"
    });

    assert.equal(user.password, null);
    assert.equal(user.role, "user");
    assert.equal(user.isEmailVerified, false);
    await user.validate();
});

test("existing admin role is not overwritten by the User schema", async () => {
    const user = new User({
        name: "CodeAtlas Admin",
        username: "codeatlas_admin",
        email: "admin@example.com",
        googleId: "google-admin",
        role: "admin",
        isEmailVerified: true
    });

    assert.equal(user.role, "admin");
    assert.equal(user.isEmailVerified, true);
    await user.validate();
});
