const test = require("node:test");
const assert = require("node:assert/strict");
const { parseGfgProfileHtml } = require("../src/services/adapters/geeksforgeeksAdapter");

function flightHtml(pageProps) {
    const chunk = `a:${JSON.stringify([null, null, null, pageProps])}\n`;
    return `<script>self.__next_f.push([1,${JSON.stringify(chunk)}])</script>`;
}

test("parses current Next.js profile payloads, including profiles with zero solved problems", () => {
    const html = flightHtml({
        username: "newuser",
        mentor: { handle: "newuser", name: "New User", bio: "Coder" },
        articleCount: { name: "New User", total_problems_solved: 0 }
    });

    const profile = parseGfgProfileHtml(html, "newuser");

    assert.equal(profile.handle, "newuser");
    assert.equal(profile.identity.name, "New User");
    assert.equal(profile.stats.problemsSolved, 0);
});

test("continues to parse legacy __NEXT_DATA__ profiles", () => {
    const html = `<script id="__NEXT_DATA__">${JSON.stringify({
        props: {
            pageProps: {
                userInfo: {
                    handle: "legacyuser",
                    name: "Legacy User",
                    total_problems_solved: 12
                }
            }
        }
    })}</script>`;

    const profile = parseGfgProfileHtml(html, "legacyuser");

    assert.equal(profile.handle, "legacyuser");
    assert.equal(profile.stats.problemsSolved, 12);
});

test("reports an unparseable successful response as a gateway error", () => {
    assert.throws(
        () => parseGfgProfileHtml("<html><body>Unexpected response</body></html>", "unknown"),
        error => error.status === 502
    );
});

test("reports a parsed page without profile data as not found", () => {
    assert.throws(
        () => parseGfgProfileHtml(flightHtml({ mentor: null, articleCount: null }), "unknown"),
        error => error.status === 404
    );
});
