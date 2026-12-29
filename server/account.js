import { createHmac, randomBytes } from "node:crypto";
import { EncryptJWT, jwtDecrypt } from "jose";

export const sessionAge = 7 * 86400;
export function configuration(request) {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  const key = process.env.DEVTUNE_ACCOUNT_KEY?.trim();
  if (
    !clientId?.endsWith(".apps.googleusercontent.com") ||
    !clientSecret ||
    !/^[\w-]{43}$/.test(key || "")
  )
    return;
  const url = new URL(request.url);
  const origin =
    process.env.DEVTUNE_ORIGIN?.trim().replace(/\/$/, "") || url.origin;
  const secure = url.protocol === "https:";
  if (
    origin !== url.origin ||
    (!secure && !["localhost", "127.0.0.1"].includes(url.hostname))
  )
    return;
  return {
    clientId,
    clientSecret,
    key: Buffer.from(key, "base64url"),
    origin,
    secure,
  };
}

function derive(config, label) {
  return createHmac("sha256", config.key)
    .update("devtune/" + label)
    .digest();
}
export const accountId = (config, sub) =>
  derive(config, "user/v1/" + sub).toString("base64url");
export const accountCode = (config, sub) =>
  "dt1." + derive(config, "library/v1/" + sub).toString("base64url");
export const random = () => randomBytes(32).toString("base64url");
const cookieName = (config, name) =>
  (config.secure ? "__Host-" : "") + "dt-" + name;

export async function sealCookie(config, name, claims, age) {
  const jwt = await new EncryptJWT(claims)
    .setProtectedHeader({ alg: "dir", enc: "A256GCM" })
    .setIssuer(config.origin)
    .setAudience(name)
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + age)
    .encrypt(derive(config, "cookies/" + name));
  if (jwt.length > 3930) throw new Error("session_size");
  return cookie(config, name, jwt, age, true);
}
function cookie(config, name, value, age, hidden) {
  return (
    cookieName(config, name) +
    "=" +
    value +
    "; Path=/; Max-Age=" +
    age +
    "; SameSite=Lax" +
    (hidden ? "; HttpOnly" : "") +
    (config.secure ? "; Secure" : "")
  );
}
export const connected = (config, value) =>
  cookie(config, "connected", value ? "1" : "", value ? sessionAge : 0, false);
export const clearCookie = (config, name) => cookie(config, name, "", 0, true);
export async function readCookie(request, config, name) {
  const prefix = cookieName(config, name) + "=";
  const value = request.headers
    .get("cookie")
    ?.split(/;\s*/)
    .find((c) => c.startsWith(prefix))
    ?.slice(prefix.length);
  if (!value || value.length > 3930) return;
  try {
    const { payload } = await jwtDecrypt(
      value,
      derive(config, "cookies/" + name),
      {
        issuer: config.origin,
        audience: name,
        keyManagementAlgorithms: ["dir"],
        contentEncryptionAlgorithms: ["A256GCM"],
      },
    );
    return payload;
  } catch {
    return;
  }
}

export function sameSite(request) {
  return (
    request.headers.get("origin") === new URL(request.url).origin &&
    ["same-origin", "none", null].includes(
      request.headers.get("sec-fetch-site"),
    )
  );
}

export async function matchingAccount(request, config) {
  const session = await readCookie(request, config, "session");
  if (
    !session?.sub ||
    request.headers.get("x-devtune-user") !== accountId(config, session.sub)
  )
    return;
  return session;
}
