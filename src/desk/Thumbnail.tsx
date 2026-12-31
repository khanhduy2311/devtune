import { useEffect, useRef } from "react";
import { makeCity, roofPosition } from "../city";
import type { Scene } from "./board";
export const cityOptions = {
  city: { wallpaper: "neon", hour: 21 },
  rain: { wallpaper: "rain", hour: 23 },
  dawn: { wallpaper: "auto", hour: 6 },
  day: { wallpaper: "auto", hour: 10 },
} as const;

export function Thumbnail({ scene }: { scene: Exclude<Scene, "studio"> }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current;
    const ctx = el?.getContext("2d");
    if (!ctx || !el) return;
    const { wallpaper, hour } = cityOptions[scene];
    const paint = makeCity(
      el.width,
      el.height,
      wallpaper,
      0,
      hour,
      roofPosition(el.width, el.height, "wide"),
    );
    paint(ctx, 1);
  }, [scene]);
  return <canvas width={208} height={108} ref={ref} aria-hidden />;
}

export function ScenePreview({ scene }: { scene: Scene }) {
  return scene === "studio" ? (
    <img src="/focus-studio.webp" alt="" />
  ) : (
    <Thumbnail scene={scene} />
  );
}
