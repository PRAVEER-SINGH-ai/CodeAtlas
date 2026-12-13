const test = require("node:test");
const assert = require("node:assert/strict");
const {
    generateAccessToken,
    verifyAccessToken
} = require("../src/utils/token");

test("access tokens do not have a fixed expiration", () => {
    const originalSecret = process.env.JWT_ACCESS_SECRET;
    process.env.JWT_ACCESS_SECRET = "unit_test_jwt_secret";

    try {
        const token = generateAccessToken("user-id");
        const decoded = verifyAccessToken(token);

        assert.equal(decoded.sub, "user-id");
        assert.equal(decoded.exp, undefined);
    } finally {
        if (originalSecret === undefined) {
            delete process.env.JWT_ACCESS_SECRET;
        } else {
            process.env.JWT_ACCESS_SECRET = originalSecret;
        }
    }
});
