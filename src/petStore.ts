import { create } from "zustand";
import { readPet, listened, type Pet } from "./pet";

import { storageKey } from "./account/session";
const key = storageKey("devtune-pet-v1");
function loadPet() {
  try {
    return readPet(JSON.parse(localStorage.getItem(key) || "null"));
  } catch {
    return readPet(null);
  }
}
export const usePet = create<Pet>(() => loadPet());
let stored = usePet.getState().seconds;
function savePet() {
  const pet = usePet.getState();
  try {
    localStorage.setItem(key, JSON.stringify(pet));
    stored = pet.seconds;
  } catch {
    /* Continue with an in-memory companion if storage is disabled. */
  }
}
export function dressPet(change: Partial<Omit<Pet, "seconds">>) {
  usePet.setState(readPet({ ...usePet.getState(), ...change }));
  savePet();
}
export function restorePet(pet: Pet) {
  usePet.setState(
    readPet({
      ...pet,
      seconds: Math.max(pet.seconds, usePet.getState().seconds),
    }),
  );
  savePet();
}

// Only the local <audio> element earns accessories, independent of YouTube.
export function followAudio(audio: HTMLAudioElement) {
  let sample: { position: number; now: number } | undefined;
  let remainder = 0;
  const point = () => ({ position: audio.currentTime, now: performance.now() });
  function tick() {
    const current = point();
    if (!sample || audio.seeking || audio.muted || audio.volume === 0) {
      sample = undefined;
      return;
    }
    remainder += listened(sample, current);
    sample = current;
    if (remainder >= 1) {
      const delta = Math.floor(remainder);
      remainder -= delta;
      usePet.setState((p) => ({ seconds: p.seconds + delta }));
      if (usePet.getState().seconds - stored >= 10) savePet();
    }
  }
  function stop() {
    tick();
    sample = undefined;
    if (usePet.getState().seconds !== stored) savePet();
  }
  function resume() {
    sample =
      !audio.paused && !audio.seeking && !audio.muted && audio.volume > 0
        ? point()
        : undefined;
  }
  audio.addEventListener("playing", resume);
  audio.addEventListener("seeked", resume);
  audio.addEventListener("volumechange", resume);
  audio.addEventListener("seeking", () => {
    sample = undefined;
  });
  audio.addEventListener("timeupdate", tick);
  for (const event of ["pause", "ended", "waiting", "emptied", "error"])
    audio.addEventListener(event, stop);
  window.addEventListener("pagehide", stop);
  window.addEventListener("pageshow", resume);
  window.addEventListener("storage", (e) => {
    if (e.key !== key) return;
    const pet = loadPet();
    stored = pet.seconds;
    usePet.setState({
      ...pet,
      seconds: Math.max(pet.seconds, usePet.getState().seconds),
    });
  });
}
