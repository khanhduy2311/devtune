import { create } from "zustand";
import { account, googleRequest } from "./session";
import { youtubeData, type Catalog } from "./youtubeData";

export const api = (signal: AbortSignal) =>
  youtubeData(
    (resource, query, signal) =>
      googleRequest("youtube", { resource, query }, signal),
    signal,
  );
type Store = { data?: Catalog; busy: boolean; error: string };
export const useCatalog = create<Store>(() => ({ busy: false, error: "" }));
export const readable = (error: unknown) =>
  error instanceof Error && error.name === "Error"
    ? error.message
    : "Không kết nối được với YouTube. Hãy thử lại.";
export async function refreshCatalog() {
  if (!account?.youtube || useCatalog.getState().busy) return;
  useCatalog.setState({ busy: true, error: "" });
  try {
    const data = await api(AbortSignal.timeout(90000)).catalog();
    useCatalog.setState({ data });
  } catch (error) {
    useCatalog.setState({ error: readable(error) });
  } finally {
    useCatalog.setState({ busy: false });
  }
}
