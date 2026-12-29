import { googleHandler } from "../server/google.js";

const handle = googleHandler();

export default {
  async fetch(request) {
    try {
      return await handle(request);
    } catch {
      return Response.json(
        { error: "unavailable" },
        { status: 503, headers: { "cache-control": "no-store" } },
      );
    }
  },
};
