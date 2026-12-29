export type Account = { id: string; key: string; youtube: boolean };
type Session = {
  enabled: boolean;
  id?: string;
  key?: string;
  youtube?: boolean;
};
export let account: Account | undefined;
const params = new URLSearchParams(location.search);
export const signInResult = params.get("google");
export let sessionIssue = "";
export let available: boolean | undefined;
export const storageKey = (key: string) =>
  account ? key + ":" + account.id : key;
const changed = "devtune-user-changed";
const hint = () =>
  document.cookie
    .split(/;\s*/)
    .some((pair) => /^(?:__Host-)?dt-connected=1$/.test(pair));

export async function googleRequest(
  action: string,
  values: Record<string, unknown> = {},
  signal?: AbortSignal,
) {
  return fetch("/api/google", {
    method: "POST",
    cache: "no-store",
    redirect: "error",
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
      "X-DevTune": "google-v1",
      ...(account ? { "X-DevTune-User": account.id } : {}),
    },
    body: JSON.stringify({ action, ...values }),
    signal: signal
      ? AbortSignal.any([signal, AbortSignal.timeout(21000)])
      : AbortSignal.timeout(16000),
  });
}
async function readSession() {
  const response = await googleRequest("session");
  const data: Session =
    response.ok &&
    response.headers.get("content-type")?.includes("application/json")
      ? await response.json()
      : { enabled: false };
  if (!response.ok && response.status !== 404) {
    throw new Error(
      response.status === 401
        ? "Phiên đã hết hạn. Hãy đăng nhập lại."
        : "Chưa kết nối được máy chủ đăng nhập.",
    );
  }
  available = data.enabled === true;
  if (
    data.id &&
    /^[\w-]{43}$/.test(data.id) &&
    /^dt1\.[\w-]{43}$/.test(data.key || "")
  )
    return { id: data.id, key: data.key!, youtube: data.youtube !== false };
}
export async function checkGoogle() {
  if (available === undefined) await readSession();
  return !!available;
}
function broadcast() {
  try {
    localStorage.setItem(changed, String(Date.now()));
  } catch {
    /* Cookies may work even without Web Storage. */
  }
}
export async function identify() {
  if (signInResult) {
    const url = new URL(location.href);
    url.searchParams.delete("google");
    history.replaceState(null, "", url);
  }
  if (hint() || signInResult === "connected") {
    try {
      account = await readSession();
      if (!account)
        sessionIssue = "Phiên Google đã hết hạn. Hãy đăng nhập lại.";
    } catch (error) {
      sessionIssue =
        error instanceof Error
          ? error.message
          : "Không kiểm tra được phiên Google.";
    }
  }
  if (signInResult === "connected" && account) broadcast();
  window.addEventListener("storage", (e) => {
    if (e.key === changed) location.reload();
  });
  window.addEventListener("pageshow", (e) => {
    if (e.persisted && (account || hint())) location.reload();
  });
}
export async function signOut(revoke: boolean) {
  const response = await googleRequest(revoke ? "revoke" : "logout");
  if (
    !response.ok &&
    response.status !== 401 &&
    !(revoke && response.status === 502)
  )
    throw new Error("Chưa đăng xuất được. Kiểm tra kết nối rồi thử lại.");
  broadcast();
  location.replace(revoke && response.status === 502 ? "/?google=revoke" : "/");
}
