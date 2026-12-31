import { create } from "zustand";

export type DeskTool =
  "presets" | "ambient" | "analytics" | "garden" | "journal" | "sync";
export const useDeskTool = create(() => ({ panel: "" as DeskTool | "" }));
export const showTool = (panel: DeskTool | "") =>
  useDeskTool.setState({ panel });
export const hideTool = () => showTool("");
