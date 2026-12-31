import type { Progress } from "./progress.ts";
export const varieties = {
  sun: "Hướng dương",
  tulip: "Tulip",
  cap: "Nấm đỏ",
  star: "Sao tím",
  cactus: "Xương rồng",
};
export type Variety = keyof typeof varieties;
export const seeds = Object.keys(varieties) as Variety[];
export const pottery = {
  clay: "Đất nung",
  sky: "Men xanh",
  rose: "Hồng đào",
  lilac: "Tím nhạt",
};
export type Pot = keyof typeof pottery;
export const skies = { day: "Ban ngày", sunset: "Hoàng hôn", night: "Ban đêm" };
export type Sky = keyof typeof skies;
export type Plot = { seed: Variety; since: number; pot: Pot };
export type GardenData = {
  plots: Plot[];
  sky: Sky;
  harvest: Partial<Record<Variety, number>>;
};
export const bloomsAfter = 3;
export const allSessions = (data: Progress) =>
  Object.values(data).reduce((n, log) => n + log.count, 0);
export const growth = (p: Plot, total: number) =>
  Math.max(0, Math.min(bloomsAfter, total - p.since));
export function readGarden(input: unknown): GardenData {
  const raw = (input ?? {}) as Partial<GardenData>;
  const harvest: GardenData["harvest"] = {};
  const plots = seeds.map((kind, index): Plot => {
    const n = raw.harvest?.[kind] ?? 0;
    if (Number.isSafeInteger(n) && n > 0) harvest[kind] = n;
    const p = raw.plots?.[index];
    return {
      seed: p && seeds.includes(p.seed) ? p.seed : kind,
      pot:
        p && Object.hasOwn(pottery, p.pot)
          ? p.pot
          : (["sky", "rose", "clay", "lilac", "sky"] as const)[index],
      since: p && Number.isSafeInteger(p.since) && p.since >= 0 ? p.since : 0,
    };
  });
  return {
    plots,
    harvest,
    sky: raw.sky && Object.hasOwn(skies, raw.sky) ? raw.sky : "day",
  };
}
export function growGarden(
  data: GardenData,
  index: number,
  total: number,
  action:
    | { type: "pot"; pot: Pot }
    | { type: "seed"; seed: Variety }
    | { type: "harvest" },
) {
  const plots = data.plots.slice();
  const p = plots[index];
  if (!p) return data;
  if (action.type === "harvest") {
    if (growth(p, total) < bloomsAfter) return data;
    plots[index] = { ...p, since: total };
    return {
      ...data,
      plots,
      harvest: { ...data.harvest, [p.seed]: (data.harvest[p.seed] ?? 0) + 1 },
    };
  }
  plots[index] =
    action.type === "seed"
      ? { ...p, seed: action.seed }
      : { ...p, pot: action.pot };
  return { ...data, plots };
}
