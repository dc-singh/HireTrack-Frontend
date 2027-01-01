import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Local development only. The browser always calls /api/v1 on the same origin;
// this proxy forwards those calls to your backend. Set VITE_API_TARGET to point
// at the Render backend, or leave it unset to use a local uvicorn server.
const target = process.env.VITE_API_TARGET || "http://127.0.0.1:8000";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    allowedHosts: true,
    proxy: {
      "/api": { target, changeOrigin: true },
    },
  },
});
