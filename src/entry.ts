import { identify } from "./account/session";

// Resolve the signed-in user before any store opens browser storage.
// Anonymous listeners never wait for a network round trip.
const root = document.getElementById("root")!;
const pending = window.setTimeout(() => {
  root.textContent = "Đang mở thư viện DevTune…";
  root.style.cssText =
    "color:#c9b5ff;font:14px monospace;text-align:center;padding-top:24vh";
}, 400);
void identify().then(async () => {
  const app = await import("./main");
  window.clearTimeout(pending);
  root.style.cssText = "";
  app.mount(root);
});
