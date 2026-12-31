import { create } from "zustand";
export const useMini = create(() => ({
  open: false,
  busy: false,
  child: null as Window | null,
}));
