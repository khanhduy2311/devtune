import { createHash } from "node:crypto";
import { configuration, matchingAccount, sameSite } from "../server/account.js";
import { get, put, del, BlobPreconditionFailedError } from "@vercel/blob";

// Each key addresses exactly one opaque private object. The browser sends
// a derived capability, never the pairing code or the AES key.
const requests = new Map();
function allowed(request, create) {
  const ip = (
    request.headers.get("x-vercel-forwarded-for") ||
    request.headers.get("x-real-ip") ||
    "local"
  ).split(",")[0];
  const now = Date.now(),
    id = (create ? "new:" : "rpc:") + ip;
  if (requests.size > 2048) {
    for (const [key, item] of requests)
      if (item.until <= now) requests.delete(key);
    if (requests.size > 4096) return false;
  }
  let counter = requests.get(id);
  if (!counter || counter.until <= now) {
    counter = { count: 0, until: now + 60000 };
    requests.set(id, counter);
  }
  return ++counter.count <= (create ? 5 : 90);
}
function respond(status, body = {}) {
  return Response.json(body, {
    status,
    headers: {
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
      "referrer-policy": "no-referrer",
    },
  });
}
// Compressed private GETs may attach a W/ transport prefix. Blob's
// conditional writes use the original quoted entity tag from PUT.
const storedTag = (tag) => tag?.replace(/^W\/(?=")/, "");
export default {
  async fetch(request) {
    if (request.method !== "POST") return respond(405);
    const requestOrigin = request.headers.get("origin");
    const allowedOrigins = [
      new URL(request.url).origin,
      "http://localhost:5217",
      "http://127.0.0.1:5217",
    ];
    if (
      !requestOrigin ||
      !allowedOrigins.includes(requestOrigin) ||
      request.headers.get("sec-fetch-site") === "cross-site"
    )
      return respond(403);
    const proof = request.headers
      .get("authorization")
      ?.match(/^Bearer ([A-Za-z0-9_-]{43})$/)?.[1];
    if (!proof) return respond(401);
    const signed = request.headers.get("x-devtune") === "account-v1";
    const maxSize = signed ? 1024 * 1024 : 384 * 1024;
    if (
      request.headers.get("content-type") !== "application/json" ||
      (!signed && request.headers.get("x-devtune") !== "sync-v1")
    )
      return respond(415);
    let user;
    if (signed) {
      const config = configuration(request);
      if (
        !config ||
        !sameSite(request) ||
        !(await matchingAccount(request, config))
      )
        return respond(401);
      user = request.headers.get("x-devtune-user");
    }
    if (Number(request.headers.get("content-length")) > maxSize + 512)
      return respond(413);
    let data;
    try {
      const text = await request.text();
      if (text.length > maxSize + 512) return respond(413);
      data = JSON.parse(text);
    } catch {
      return respond(400);
    }
    const { action, version: received, box } = data ?? {};
    const version =
      typeof received === "string" ? storedTag(received) : received;
    if (!["read", "create", "update", "delete"].includes(action))
      return respond(400);
    const hasVersion =
      typeof version === "string" &&
      version.length >= 1 &&
      version.length < 200 &&
      !/[\r\n*]/.test(version);
    if (
      (action === "update" || action === "delete" || version != null) &&
      !hasVersion
    )
      return respond(400);
    if (action === "create" && version != null) return respond(400);
    if (
      (action === "create" || action === "update") &&
      (typeof box !== "string" ||
        box.length < 54 ||
        box.length > maxSize ||
        !/^[a-zA-Z0-9_-]+$/.test(box))
    )
      return respond(400);
    if (!allowed(request, action === "create")) return respond(429);
    if (!process.env.BLOB_READ_WRITE_TOKEN) return respond(503);
    const path = signed
      ? "accounts-v1/" + user + ".bin"
      : "library-v1/" +
        createHash("sha256").update(proof).digest("hex") +
        ".bin";
    try {
      if (action === "read") {
        const result = await get(path, {
          access: "private",
          useCache: false,
          headers: { "accept-encoding": "identity" },
          ifNoneMatch: version,
        });
        if (!result) return respond(404);
        if (result.statusCode === 304)
          return respond(200, { unchanged: true, version });
        const etag = storedTag(result.blob.etag);
        if (version && etag === version) {
          await result.stream.cancel();
          return respond(200, { unchanged: true, version });
        }
        if (result.blob.size > maxSize) return respond(413);
        return respond(200, {
          version: etag,
          box: await new Response(result.stream).text(),
        });
      }
      if (action === "delete") {
        await del(path, { ifMatch: version });
        return respond(200, { deleted: true });
      }
      const written = await put(path, box, {
        access: "private",
        contentType: "application/octet-stream",
        addRandomSuffix: false,
        allowOverwrite: action === "update",
        ...(action === "update" ? { ifMatch: version } : {}),
      });
      return respond(200, { version: written.etag });
    } catch (err) {
      if (
        err instanceof BlobPreconditionFailedError ||
        /already exists|precondition failed/i.test(err?.message ?? "")
      )
        return respond(409);
      // Do not return internal storage URLs or tokens in browser errors.
      return respond(503);
    }
  },
};
