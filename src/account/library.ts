import type { Library, Track, List } from "../model.ts";

// Browsing a private playlist never adds it to the saved library. A favorite
// or an explicit copy retains the chosen playable links independently.
export function persistentLibrary(l: Library): Library {
  // Derived membership may depend on private listening history. Only keep
  // its rule and compute the current result again when opening the library.
  if (l.lists.some((p) => p.smart && p.ids.length)) {
    l = { ...l, lists: l.lists.map((p) => (p.smart ? { ...p, ids: [] } : p)) };
  }
  if (
    !l.lists.some((p) => p.youtube) &&
    !Object.values(l.tracks).some((t) => t.session)
  )
    return l;
  const tracks = Object.fromEntries(
    Object.entries(l.tracks).filter(([, t]) => !t.session),
  );
  return {
    ...l,
    tracks,
    lists: l.lists.filter((p) => !p.youtube),
    view: l.lists.some((p) => p.id === l.view && p.youtube)
      ? "library"
      : l.view,
    history: l.history.filter((id) => tracks[id]),
    likes: l.likes.filter((id) => tracks[id]),
  };
}
function saved(t: Track) {
  const { session: _, ...copy } = t;
  return copy;
}
export function retainSavedTracks(
  l: Library,
  change: Partial<Library>,
): Partial<Library> {
  if (!change.lists && !change.likes) return change;
  const tracks = change.tracks ?? l.tracks;
  let result: Library["tracks"] | undefined;
  function retain(id: string) {
    if (!tracks[id]?.session) return;
    result ??= { ...tracks };
    result[id] = saved(tracks[id]);
  }
  change.likes?.forEach(retain);
  for (const list of change.lists ?? [])
    if (!list.youtube && !list.smart) list.ids.forEach(retain);
  return result ? { ...change, tracks: result } : change;
}
export function restoreBrowsing(old: Library, fresh: Library): Library {
  const browsing = old.lists.filter((p) => p.youtube);
  if (!browsing.length) return fresh;
  const tracks = { ...fresh.tracks };
  for (const p of browsing)
    for (const id of p.ids)
      if (!tracks[id] && old.tracks[id])
        tracks[id] = { ...old.tracks[id], session: true };
  return {
    ...fresh,
    tracks,
    lists: [...fresh.lists, ...browsing],
    history: old.history.filter((id) => tracks[id]),
    view: browsing.some((p) => p.id === old.view) ? old.view : fresh.view,
  };
}
export function openOnline(
  l: Library,
  source: string,
  title: string,
  batch: Track[],
): Partial<Library> & { view: string } {
  const tracks = { ...l.tracks };
  const list: List = {
    id: "online-" + source,
    name: title,
    cover: 5,
    ids: batch.map((t) => t.id),
    youtube: source,
  };
  for (const t of batch) {
    const existing = tracks[t.id];
    if (!existing || existing.session)
      tracks[t.id] = { ...t, plays: existing?.plays ?? t.plays, session: true };
  }
  return {
    lists: [...l.lists.filter((p) => p.id !== list.id), list],
    tracks,
    view: list.id,
  };
}
export function importPlaylist(
  l: Library,
  title: string,
  items: Track[],
  id: string,
  addLikes = false,
) {
  const tracks = { ...l.tracks };
  const ids = [...new Set(items.map((t) => t.id))];
  for (const t of items.slice().reverse()) {
    const prev = tracks[t.id];
    // Session previews were inserted in playback order. Remove each transient
    // key before promoting it so the newest-first library keeps that order.
    if (prev?.session) delete tracks[t.id];
    tracks[t.id] =
      prev && (!prev.session || !t.duration)
        ? saved(prev)
        : saved({ ...t, plays: prev?.plays ?? t.plays });
  }
  const name = title.trim().slice(0, 100) || "Playlist YouTube";
  const list: List = { id, name, cover: l.lists.length % 9, ids };
  return {
    tracks,
    lists: [...l.lists, list],
    view: id,
    ...(addLikes ? { likes: [...new Set([...ids, ...l.likes])] } : {}),
  };
}
