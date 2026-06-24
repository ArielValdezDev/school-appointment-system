import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");

  return {
    plugins: [react()],
    server: {
      port: 5173,
      host: "0.0.0.0",
      proxy: {
        "/api": {
          target:       "http://backend:3000",
          changeOrigin: true,
        },
      },
    },
    define: {
      "import.meta.env.VITE_INSTITUTION_NAME":   JSON.stringify(env.VITE_INSTITUTION_NAME   ?? "Wellspring School"),
      "import.meta.env.VITE_INSTITUTION_DOMAIN":  JSON.stringify(env.VITE_INSTITUTION_DOMAIN ?? "wellspring.edu.ar"),
      "import.meta.env.VITE_API_URL":             JSON.stringify(env.VITE_API_URL            ?? "http://localhost:3000/api"),
    },
  };
});
