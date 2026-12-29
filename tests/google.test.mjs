import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { googleHandler, youtubeUrl } from "../server/google.js";
import { youtubeScope } from "../src/account/youtubeData.ts";
import sync from "../api/sync.js";
import { OAuth2Client } from "google-auth-library";

process.env.DEVTUNE_ACCOUNT_KEY = randomBytes(32).toString("base64url");
process.env.GOOGLE_CLIENT_ID = "devtune-tests.apps.googleusercontent.com";
process.env.GOOGLE_CLIENT_SECRET = "only-for-unit-tests";
const origin = "https://devtune.example.com";
const endpoint = origin + "/api/google";
const post = (action, cookie = "", user = "", attrs = {}) =>
  new Request(endpoint, {
    method: "POST",
    headers: {
      origin,
      cookie,
      "X-DevTune": "google-v1",
      "X-DevTune-User": user,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ action, ...attrs }),
  });
const cookie = (r, name) =>
  r.headers
    .getSetCookie()
    .find((s) => s.includes(name + "="))
    .split(";")[0];

async function authenticate(subject, testcase = "ok") {
  const basic = testcase === "basic";
  let nonce,
    verifier,
    revoked = false,
    fetches = 0;
  const handle = googleHandler(
    (options) => {
      const oauth = new OAuth2Client(options);
      oauth.getToken = async (params) => {
        assert.equal(params.code, "code");
        verifier = params.codeVerifier;
        return {
          tokens: {
            access_token: "top-secret-access",
            refresh_token: "top-secret-refresh",
            id_token: "id_token",
            expiry_date: Date.now() + (testcase === "refresh" ? 0 : 300000),
            scope:
              basic || testcase === "denied"
                ? "openid"
                : "openid " + youtubeScope,
          },
        };
      };
      oauth.verifyIdToken = async (input) => {
        assert.equal(input.audience, process.env.GOOGLE_CLIENT_ID);
        return {
          getPayload: () => ({
            sub: subject,
            nonce: testcase === "wrongNonce" ? "bad" : nonce,
          }),
        };
      };
      oauth.refreshAccessToken = async () => ({
        credentials: {
          access_token: "renewed",
          expiry_date: Date.now() + 3600000,
        },
      });
      oauth.revokeToken = async (token) => {
        assert.equal(token, "top-secret-refresh");
        revoked = true;
      };
      return oauth;
    },
    async (url, init) => {
      fetches++;
      assert.equal(new URL(url).hostname, "www.googleapis.com");
      assert.equal(
        init.headers.Authorization,
        testcase === "refresh" ? "Bearer renewed" : "Bearer top-secret-access",
      );
      return Response.json({ items: [] });
    },
  );
  const start = await handle(
    new Request(endpoint + (basic ? "?op=login" : "?op=youtube"), {
      method: "POST",
      headers: { origin },
    }),
  );
  assert.equal(start.status, 303);
  const url = new URL(start.headers.get("location"));
  assert.equal(url.origin, "https://accounts.google.com");
  assert.equal(
    url.searchParams.get("scope"),
    basic ? "openid" : "openid " + youtubeScope,
  );
  assert.equal(
    url.searchParams.get("access_type"),
    basic ? "online" : "offline",
  );
  assert.equal(url.searchParams.get("redirect_uri"), endpoint);
  assert.equal(url.searchParams.get("code_challenge_method"), "S256");
  nonce = url.searchParams.get("nonce");
  assert.ok(nonce);
  assert.match(start.headers.get("set-cookie"), /HttpOnly; Secure/);
  const returned = await handle(
    new Request(
      endpoint +
        "?code=code&state=" +
        (testcase === "badState" ? "denied" : url.searchParams.get("state")),
      { headers: { cookie: cookie(start, "dt-flow") } },
    ),
  );
  assert.equal(returned.status, 303);
  if (["denied", "wrongNonce", "badState"].includes(testcase)) {
    assert.doesNotMatch(returned.headers.get("location"), /connected/);
    assert.doesNotMatch(returned.headers.get("set-cookie"), /dt-session=/);
    return;
  }
  assert.equal(returned.headers.get("location"), "/?google=connected");
  assert.ok(verifier);
  const c = cookie(returned, "dt-session");
  assert.doesNotMatch(c, /top-secret|private-user/);
  const res = await handle(post("session", c));
  assert.equal(res.status, 200);
  const info = await res.json();
  assert.doesNotMatch(JSON.stringify(info), /secret|private-user|token/);
  assert.ok(info.id && info.key);
  assert.equal(info.youtube, !basic);
  assert.equal(
    (
      await handle(
        post("youtube", c, "wrong", { resource: "channels", query: {} }),
      )
    ).status,
    401,
  );
  assert.equal(
    (
      await handle(
        post("youtube", c, info.id, { resource: "channels", query: {} }),
      )
    ).status,
    basic ? 403 : 200,
  );
  assert.equal(fetches, basic ? 0 : 1);
  assert.equal((await handle(post("revoke", c, info.id))).status, 200);
  assert.ok(revoked);
  return info;
}

test("OAuth uses verified Google identity, state, nonce, PKCE, secure cookies and per-account storage", async () => {
  const a = await authenticate("private-user-A");
  const b = await authenticate("private-user-B");
  assert.notEqual(a.id, b.id);
  assert.notEqual(a.key, b.key);
  assert.deepEqual(await authenticate("private-user-A", "refresh"), a);
  assert.deepEqual(await authenticate("private-user-A", "basic"), {
    ...a,
    youtube: false,
  });
  for (const error of ["badState", "wrongNonce", "denied"])
    await authenticate("private-user-A", error);
});
test("No account access on a stale tab, cross-site request, or unknown Google endpoint", async () => {
  const f = googleHandler();
  const bad = post("session");
  bad.headers.set("origin", "https://unrelated.example");
  assert.equal((await f(bad)).status, 403);
  assert.deepEqual(
    await (await f(post("session", "__Host-dt-session=expired"))).json(),
    { enabled: true },
  );
  const missing = post("youtube");
  assert.equal((await f(missing)).status, 401);
  missing.headers.set("x-devtune", "account-v1");
  missing.headers.set("authorization", "Bearer " + "x".repeat(43));
  assert.equal((await sync.fetch(missing)).status, 401);
  assert.equal(youtubeUrl("search", {}), undefined);
  assert.equal(youtubeUrl("videos", { id: "bad" }), undefined);
  assert.equal(youtubeUrl("playlistItems", { playlistId: "WL" }), undefined);
  assert.ok(youtubeUrl("playlistItems", { playlistId: "LL" }));
  const url = new URL(
    youtubeUrl("playlists", {
      mine: "true",
      pageToken: "page",
      key: "not-forwarded",
      fields: "not-forwarded",
    }),
  );
  assert.equal(url.searchParams.get("mine"), "true");
  assert.equal(url.searchParams.get("pageToken"), "page");
  assert.equal(url.searchParams.get("maxResults"), "50");
  assert.doesNotMatch(url.href, /not-forwarded/);
});
