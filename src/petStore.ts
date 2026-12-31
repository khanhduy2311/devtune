import { create } from "zustand";
import { readPet, type Pet } from "./pet";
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
export function savePet(pet: Pet) {
  const clean = readPet(pet);
  usePet.setState(clean, true);
  try {
    localStorage.setItem(key, JSON.stringify(clean));
    return true;
  } catch {
    return false;
  }
}
export function restorePet(pet: Pet) {
  return savePet({
    ...pet,
    seconds: Math.max(pet.seconds, usePet.getState().seconds),
  });
}

window.addEventListener("storage", (e) => {
  if (e.key === key || e.key === null) usePet.setState(loadPet(), true);
});
