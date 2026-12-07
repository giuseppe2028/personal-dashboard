import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";

function normalizeApiUrl(raw?: string): string {
  const val = (raw ?? "").trim();
  if (!val) return "http://localhost:8080";
  const withScheme =
    val.startsWith("http://") || val.startsWith("https://") ? val : `https://${val}`;
  return withScheme.replace(/\/$/, "");
}

// CSP applicata solo in build (in dev Vite usa script inline)
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ".", "VITE_");
  const api = normalizeApiUrl(env.VITE_API_URL);
  const csp = {
    name: "csp",
    apply: "build" as const,
    transformIndexHtml: () => [
      {
        tag: "meta",
        injectTo: "head" as const,
        attrs: {
          "http-equiv": "Content-Security-Policy",
          content: `default-src 'self'; connect-src 'self' ${api}; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'`,
        },
      },
    ],
  };
  return { plugins: [react(), tailwind(), csp] };
});
