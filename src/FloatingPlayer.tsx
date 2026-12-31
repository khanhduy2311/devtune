import { useEffect, useState, useRef } from "react";
import { createPortal } from "react-dom";
import {
  PictureInPicture2,
  SkipBack,
  SkipForward,
  Play,
  Pause,
  ArrowUpRight,
} from "lucide-react";
import type { Track } from "./model";
import { useLib, usePlayer, toast } from "./store";
import { advance, toggle } from "./playback";
import { Cover, TrackTitle } from "./ui";
import { themeStyle } from "./theme";
import { Video } from "./Player";
import "./float.css";

type PiP = {
  requestWindow: (o: { width: number; height: number }) => Promise<Window>;
};
export const pip = (window as Window & { documentPictureInPicture?: PiP })
  .documentPictureInPicture;
export function copyStyles(target: Document) {
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      const rules = Array.from(sheet.cssRules)
        .map((rule) => rule.cssText)
        .join(" ");
      const style = target.createElement("style");
      style.textContent = rules;
      target.head.append(style);
    } catch {
      if (sheet.href) {
        const link = target.createElement("link");
        link.rel = "stylesheet";
        link.href = sheet.href;
        target.head.append(link);
      }
    }
  }
}

export function FloatingPlayer({ t, token }: { t?: Track; token: number }) {
  const [opening, setOpening] = useState(false);
  const [floating, setFloating] = useState<Document | null>(null);
  const child = useRef<Window | null>(null);
  const theme = useLib((l) => l.theme);
  const accent = useLib((l) => l.accent);
  const glass = useLib((l) => l.glass);
  const playing = usePlayer((p) => p.playing);
  const shown = !!(t?.video && token);
  useEffect(
    () => () => {
      child.current?.close();
    },
    [],
  );
  useEffect(() => {
    if (!t || !token) child.current?.close();
  }, [t, token]);
  async function popOut() {
    if (!pip || child.current || opening) return;
    setOpening(true);
    try {
      const w = await pip.requestWindow({ width: 416, height: 322 });
      const fallback = window.setTimeout(() => {
        if (child.current === w) {
          w.close();
          toast("Cửa sổ nổi chưa tải được. Đã đưa trình phát về trang chính.");
        }
      }, 12000);
      w.document.title = "DevTune";
      w.document.documentElement.lang = "vi";
      w.addEventListener(
        "pagehide",
        () => {
          clearTimeout(fallback);
          if (child.current !== w) return;
          child.current = null;
          setOpening(false);
          setFloating(null);
        },
        { once: true },
      );
      child.current = w;
      // The browser creates a blank PiP document. Use the app's own page so
      // the YouTube iframe receives the real DevTune origin and HTTP referrer.
      w.document.body.style.cssText = "margin:0;background:#14141d";
      const frame = w.document.createElement("iframe");
      frame.title = "DevTune";
      frame.allow = "autoplay; encrypted-media; fullscreen; picture-in-picture";
      frame.src = new URL("/floating.html", location.origin).href;
      frame.style.cssText =
        "width:100%;height:100%;position:absolute;inset:0;border:0";
      frame.addEventListener(
        "load",
        () => {
          if (child.current !== w || !frame.contentDocument?.body) return;
          clearTimeout(fallback);
          copyStyles(frame.contentDocument);
          setFloating(frame.contentDocument);
          setOpening(false);
        },
        { once: true },
      );
      w.document.body.append(frame);
    } catch {
      child.current?.close();
      setOpening(false);
      toast(
        "Không thể mở cửa sổ nổi. Hãy dùng Chrome hoặc Edge trên máy tính.",
      );
    }
  }
  if (!t) return null;
  if (!floating)
    return shown ? (
      <Video t={t} token={token} float={pip ? popOut : undefined} />
    ) : null;
  const returnToTab = () => {
    child.current?.close();
    child.current = null;
    setFloating(null);
  };
  return (
    <>
      {shown && (
        <button className="pip-return" onClick={returnToTab}>
          <PictureInPicture2 />
          Đưa trình phát về đây <ArrowUpRight size={16} />
        </button>
      )}
      {createPortal(
        <div className="float-app" style={themeStyle({ theme, accent, glass })}>
          {shown ? (
            <Video t={t} token={token} floating />
          ) : (
            <div className="float-cover">
              <Cover track={t} />
            </div>
          )}
          <div className="float-controls">
            <TrackTitle track={t} />
            <button
              className="icon"
              title="Bài trước"
              onClick={() => advance(-1)}
            >
              <SkipBack size={16} fill="currentColor" />
            </button>
            <button
              className="float-toggle"
              title={playing ? "Tạm dừng" : "Phát"}
              onClick={toggle}
            >
              {playing ? (
                <Pause size={17} fill="currentColor" />
              ) : (
                <Play size={17} fill="currentColor" />
              )}
            </button>
            <button
              className="icon"
              title="Bài tiếp theo"
              onClick={() => advance(1)}
            >
              <SkipForward size={16} fill="currentColor" />
            </button>
          </div>
        </div>,
        floating.body,
      )}
    </>
  );
}
