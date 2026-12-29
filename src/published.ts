import type { Library, List, Track } from "./model";

type Album = Omit<List, "ids"> & { tracks: Track[] };

// Install once in both new and existing browser libraries. A later rename,
// reorder or deletion belongs to the listener and survives app upgrades.
export function installAlbum(library: Library, album: Album): Library {
  if (library.installedPlaylists?.[album.id]) return library;
  const existing =
    library.lists.find((p) => p.id === album.id) ??
    library.lists.find(
      (p) => p.name.trim().toLowerCase() === album.name.toLowerCase(),
    );
  const tracks = { ...library.tracks };
  const ids = new Set([
    ...(existing?.ids ?? []),
    ...album.tracks.map((t) => t.id),
  ]);
  // The library view is newest first. Insert the batch in reverse there.
  for (const item of album.tracks.slice().reverse()) {
    const saved = tracks[item.id];
    if (!saved) tracks[item.id] = item;
    else if (
      saved.video === item.video &&
      item.duration &&
      saved.timing !== "live"
    ) {
      tracks[item.id] = {
        ...saved,
        duration: item.duration,
        timing: undefined,
      };
    }
  }
  const list: List = {
    id: existing?.id ?? album.id,
    name: existing?.name ?? album.name,
    cover: existing?.cover ?? album.cover,
    ids: [...ids],
  };
  const lists = library.lists.slice();
  if (existing) lists[lists.indexOf(existing)] = list;
  else lists.splice(1, 0, list);
  return {
    ...library,
    tracks,
    lists,
    installedPlaylists: { ...library.installedPlaylists, [album.id]: list.id },
  };
}

export function linkedPlaylist(library: Library, url: URL) {
  const slug = url.searchParams.get("playlist");
  if (!slug) return;
  const id = library.installedPlaylists?.[slug];
  return library.lists.find((p) => p.id === id)?.id;
}
