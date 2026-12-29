import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig({
  plugins: [react()],
  optimizeDeps: { include: ["sql.js"] },
  server: {
    port: 5217,
    strictPort: true,
    proxy: {
      "/api/sync": {
        target: "https://devtune-six.vercel.app",
        changeOrigin: true,
      },
    },
  },
});
