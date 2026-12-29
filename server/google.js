import { createHash } from "node:crypto";
import { OAuth2Client } from "google-auth-library";
import {
  configuration,
  sessionAge,
  accountCode,
  accountId,
  random,
  sameSite,
  connected,
  clearCookie,
  sealCookie,
  readCookie,
  matchingAccount,
} from "./account.js";

const scope = "https://www.googleapis.com/auth/youtube.readonly";
function respond(status, body = {}, cookies = [], location) {
  const headers = new Headers({
    "cache-control": "private, no-store",
    "referrer-policy": "no-referrer",
    "x-content-type-options": "nosniff",
    "x-frame-options": "DENY",
  });
  for (const cookie of cookies) headers.append("set-cookie", cookie);
  if (location) {
    headers.set("location", location);
    return new Response(null, { status: 303, headers });
  }
  return Response.json(body, { status, headers });
}
function redirect(location, cookies = []) {
  return respond(303, {}, cookies, location);
}
const signOut = (c) => [
  clearCookie(c, "session"),
  connected(c, false),
  clearCookie(c, "flow"),
];

async function begin(c, oauth, youtube, owner) {
  const state = random(),
    verifier = random(),
    nonce = random();
  const url = oauth.generateAuthUrl({
    access_type: youtube ? "offline" : "online",
    prompt: youtube ? "select_account consent" : "select_account",
    scope: youtube ? ["openid", scope] : ["openid"],
    state,
    nonce,
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    code_challenge_method: "S256",
  });
  return redirect(url, [
    await sealCookie(
      c,
      "flow",
      { state, verifier, nonce, youtube, owner },
      600,
    ),
  ]);
}
async function finish(request, c, oauth) {
  const params = new URL(request.url).searchParams;
  const flow = await readCookie(request, c, "flow");
  const cleared = [clearCookie(c, "flow")];
  const error = (reason) => redirect("/?google=" + reason, cleared);
  if (!flow?.state || flow.state !== params.get("state")) return error("state");
  if (params.has("error"))
    return error(params.get("error") === "access_denied" ? "denied" : "failed");
  const code = params.get("code");
  if (!code || code.length > 4096) return error("failed");
  try {
    const { tokens } = await oauth.getToken({
      code,
      codeVerifier: flow.verifier,
    });
    // Older flows predate sign-in without YouTube. Only a new explicitly
    // basic flow can succeed without the read-only grant.
    const youtube = flow.youtube !== false;
    if (!tokens.access_token || !tokens.id_token) return error("failed");
    if (youtube && !tokens.scope?.split(" ").includes(scope))
      return error("scope");
    const verified = await oauth.verifyIdToken({
      idToken: tokens.id_token,
      audience: c.clientId,
    });
    const claims = verified.getPayload();
    if (!claims?.sub || claims.nonce !== flow.nonce) return error("state");
    if (flow.owner && claims.sub !== flow.owner) return error("mismatch");
    const cookie = await sealCookie(
      c,
      "session",
      {
        sub: claims.sub,
        youtube,
        access: tokens.access_token,
        refresh: tokens.refresh_token,
        until: tokens.expiry_date || Date.now() + 3500 * 1000,
      },
      sessionAge,
    );
    return redirect("/?google=connected", [
      ...cleared,
      cookie,
      connected(c, true),
    ]);
  } catch {
    return error("failed");
  }
}

const queries = {
  channels: {
    part: "snippet",
    fields: "items(snippet(title,thumbnails))",
    mine: "true",
  },
  playlists: {
    part: "snippet,contentDetails,status",
    fields:
      "nextPageToken,items(id,snippet(title,thumbnails),contentDetails(itemCount),status(privacyStatus))",
  },
  playlistItems: {
    part: "contentDetails",
    fields: "nextPageToken,items(contentDetails(videoId))",
  },
  videos: {
    part: "snippet,contentDetails,status",
    fields:
      "nextPageToken,items(id,snippet(title,channelTitle,liveBroadcastContent),contentDetails(duration),status(embeddable,privacyStatus,uploadStatus))",
  },
};
export function youtubeUrl(resource, query) {
  if (
    typeof resource !== "string" ||
    !Object.hasOwn(queries, resource) ||
    !query ||
    typeof query !== "object"
  )
    return;
  const params = new URLSearchParams(queries[resource]);
  const { id, playlistId, pageToken } = query;
  const isList = (v) => typeof v === "string" && /^[-\w]{10,100}$/.test(v);
  if (resource === "playlists") {
    if (isList(id)) params.set("id", id);
    else if (query.mine === "true") params.set("mine", "true");
    else return;
  } else if (resource === "playlistItems") {
    if (playlistId !== "LL" && !isList(playlistId)) return;
    params.set("playlistId", playlistId);
  } else if (resource === "videos") {
    if (query.myRating === "like") params.set("myRating", "like");
    else if (typeof id === "string" && /^[-\w]{11}(,[-\w]{11}){0,49}$/.test(id))
      params.set("id", id);
    else return;
  }
  if (!params.has("id")) {
    params.set("maxResults", "50");
    if (pageToken) {
      if (typeof pageToken !== "string" || pageToken.length > 1024) return;
      params.set("pageToken", pageToken);
    }
  }
  return "https://www.googleapis.com/youtube/v3/" + resource + "?" + params;
}

export function googleHandler(
  makeClient = (options) => new OAuth2Client(options),
  fetchGoogle = fetch,
) {
  return async function handle(request) {
    const c = configuration(request);
    const url = new URL(request.url);
    const callback = request.method === "GET" && url.searchParams.has("state");
    const operation = url.searchParams.get("op");
    const login =
      request.method === "POST" &&
      (operation === "login" || operation === "youtube");
    if (!callback && request.method !== "POST") return respond(405);
    if (!callback && !sameSite(request)) return respond(403);
    if (
      !callback &&
      !login &&
      (request.headers.get("x-devtune") !== "google-v1" ||
        request.headers.get("content-type") !== "application/json")
    )
      return respond(415);
    if (!c)
      return login || callback
        ? redirect("/?google=setup")
        : respond(200, { enabled: false });
    const oauth = makeClient({
      clientId: c.clientId,
      clientSecret: c.clientSecret,
      redirectUri: c.origin + "/api/google",
    });
    if (login) {
      const youtube = operation === "youtube";
      const current = youtube
        ? await readCookie(request, c, "session")
        : undefined;
      return begin(c, oauth, youtube, current?.sub);
    }
    if (callback) return finish(request, c, oauth);
    if (Number(request.headers.get("content-length")) > 4096)
      return respond(413);
    let data;
    try {
      const text = await request.text();
      if (text.length > 4096) return respond(413);
      data = JSON.parse(text);
    } catch {
      return respond(400);
    }
    const action = data?.action;
    if (!["session", "logout", "revoke", "youtube"].includes(action))
      return respond(400);
    const token =
      action === "session"
        ? await readCookie(request, c, "session")
        : await matchingAccount(request, c);
    if (!token?.sub) {
      if (action === "session") return respond(200, { enabled: true });
      return respond(401);
    }
    if (action === "logout") return respond(200, { done: true }, signOut(c));
    if (action === "revoke") {
      try {
        await oauth.revokeToken(token.refresh || token.access);
        return respond(200, { done: true }, signOut(c));
      } catch {
        return respond(502, { done: false }, signOut(c));
      }
    }
    if (action === "youtube" && token.youtube === false)
      return respond(403, {
        error: { errors: [{ reason: "insufficientPermissions" }] },
      });
    let access = token.access;
    const cookies = [];
    if (token.youtube !== false && token.until <= Date.now() + 90000) {
      if (!token.refresh) return respond(401, {}, signOut(c));
      try {
        oauth.setCredentials({ refresh_token: token.refresh });
        const { credentials } = await oauth.refreshAccessToken();
        if (!credentials.access_token) return respond(401, {}, signOut(c));
        access = credentials.access_token;
        const age = token.exp - Math.floor(Date.now() / 1000);
        if (age <= 0) return respond(401, {}, signOut(c));
        cookies.push(
          await sealCookie(
            c,
            "session",
            {
              sub: token.sub,
              youtube: true,
              access,
              refresh: credentials.refresh_token || token.refresh,
              until: credentials.expiry_date || Date.now() + 3500 * 1000,
            },
            age,
          ),
        );
      } catch (error) {
        if (error?.response?.data?.error === "invalid_grant")
          return respond(401, {}, signOut(c));
        return respond(503);
      }
    }
    if (action === "session")
      return respond(
        200,
        {
          enabled: true,
          id: accountId(c, token.sub),
          key: accountCode(c, token.sub),
          youtube: token.youtube !== false,
        },
        cookies,
      );
    const target = youtubeUrl(data.resource, data.query);
    if (!target) return respond(400);
    try {
      const response = await fetchGoogle(target, {
        headers: { Authorization: "Bearer " + access },
        redirect: "error",
        cache: "no-store",
        signal: AbortSignal.timeout(16000),
      });
      const page = await response.json();
      if (!response.ok) {
        const reason = page.error?.errors?.[0]?.reason;
        return respond(
          response.status,
          { error: { errors: [{ reason }] } },
          cookies,
        );
      }
      return respond(
        200,
        { items: page.items || [], nextPageToken: page.nextPageToken },
        cookies,
      );
    } catch {
      return respond(503, {}, cookies);
    }
  };
}
