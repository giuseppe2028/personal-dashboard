import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
const api = process.env.VITE_API_URL ?? "http://localhost:3000";
// CSP applicata solo in build (in dev Vite usa script inline)
const csp = { name: "csp", apply: "build" as const, transformIndexHtml: () => [{ tag: "meta", injectTo: "head" as const,
  attrs: { "http-equiv": "Content-Security-Policy", content: `default-src 'self'; connect-src 'self' ${api}; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'` } }] };
export default defineConfig({ plugins: [react(), tailwind(), csp] });
