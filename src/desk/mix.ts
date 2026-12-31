export const channels = {
  rain: "Mưa rơi",
  keyboard: "Bàn phím",
  cafe: "Quán cà phê",
  ocean: "Sóng biển",
  fire: "Lò sưởi",
} as const;
export type Channel = keyof typeof channels;
export const sounds = Object.keys(channels) as Channel[];
export type Mix = Record<Channel, number> & { master: number };
export const silent: Mix = {
  rain: 0,
  keyboard: 0,
  cafe: 0,
  ocean: 0,
  fire: 0,
  master: 65,
};
export const initialMix: Mix = { ...silent, rain: 45 };
export function readMix(value: unknown): Mix {
  if (!value || typeof value !== "object") return { ...initialMix };
  const mix = { ...silent };
  for (const key of [...sounds, "master"] as const) {
    const n = (value as Partial<Mix>)[key];
    if (typeof n === "number" && Number.isFinite(n))
      mix[key] = Math.max(0, Math.min(100, Math.round(n)));
  }
  return mix;
}
export const hasSound = (mix: Mix) => sounds.some((key) => mix[key] > 0);
export function ambientCommand(args: string) {
  const [name, level, extra] = args.trim().toLowerCase().split(/\s+/);
  if (!name) return { type: "open" } as const;
  if (name === "off" && level === undefined) return { type: "off" } as const;
  if (name === "on" && level === undefined) return { type: "on" } as const;
  if (
    sounds.includes(name as Channel) &&
    extra === undefined &&
    (level === undefined || (/^\d{1,3}$/.test(level) && Number(level) <= 100))
  )
    return {
      type: "level",
      key: name as Channel,
      level: Number(level ?? 50),
    } as const;
  return null;
}
