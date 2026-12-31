import { useEffect, useRef, type ReactNode, type CSSProperties } from "react";
import { Heart, X } from "lucide-react";
import { useLib, like } from "./store";
import { clock, type Track } from "./model";
export function Cover({ n = 0, track }: { n?: number; track?: Track }) {
  const k = track?.cover ?? n;
  return (
    <span
      className="art"
      style={{
        backgroundPosition: (k % 3) * 50 + "% " + Math.floor(k / 3) * 50 + "%",
      }}
    >
      {track?.video && (
        <img
          alt=""
          src={"https://i.ytimg.com/vi/" + track.video + "/mqdefault.jpg"}
          onError={(e) => (e.currentTarget.hidden = true)}
        />
      )}
    </span>
  );
}
export function Equalizer() {
  return (
    <span className="eq" aria-hidden>
      {[9, 17, 12, 6].map((x, i) => (
        <i style={{ height: x, animationDelay: -i * 0.26 + "s" }} key={i} />
      ))}
    </span>
  );
}
export function Favorite({ id }: { id: string }) {
  const liked = useLib((l) => l.likes.includes(id)),
    label = liked ? "Bỏ yêu thích" : "Yêu thích bài hát";
  return (
    <button
      className={"icon favorite " + (liked ? "active" : "")}
      title={label}
      aria-label={label}
      aria-pressed={liked}
      onClick={() => like(id)}
    >
      <Heart size={18} fill={liked ? "currentColor" : "none"} />
    </button>
  );
}
export function Modal({
  title,
  titleExtra,
  close,
  children,
  className,
}: {
  title: string;
  titleExtra?: ReactNode;
  close: () => void;
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      className={className}
      aria-label={title}
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <section>
        <header>
          <h2>{title}</h2>
          {titleExtra}
          <button className="icon" aria-label="Đóng" onClick={close}>
            <X />
          </button>
        </header>
        {children}
      </section>
    </dialog>
  );
}
export const styleVar = (name: string, value: string) =>
  ({ ["--" + name]: value }) as CSSProperties;
export function trackTime(track: Track) {
  if (track.timing === "live") return "LIVE";
  if (track.duration) return clock(track.duration);
  return track.timing === "unavailable" ? "--:--" : "…";
}
export function TrackTitle({ track }: { track: Track }) {
  const [artist, genre] = track.filename
    ? track.author.split(" · ")
    : [track.author];
  return (
    <span className="track-title">
      <strong title={track.title}>{track.title}</strong>
      <small>
        <span className="mobile-time">{trackTime(track)} · </span>
        {artist}
        {genre && <span className="demo-genre"> · {genre}</span>}
      </small>
    </span>
  );
}
