// The dev server does two jobs: it serves the app, and it passes the app's
// lookups (/ctb/...) on to the CompareTheBricks Developer API with your key
// added. So the key stays in .env.local on your computer and never reaches the
// browser, and the browser only ever talks to this server.
import { existsSync, readFileSync } from "node:fs";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import basicSsl from "@vitejs/plugin-basic-ssl";

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), "CTB_");
  const PLACEHOLDER = "ctb_live_your_key_here";
  if (command === "serve" && env.CTB_API_KEY === PLACEHOLDER) {
    throw new Error("Put your CompareTheBricks API key in .env.local in place of ctb_live_your_key_here, then run this again.");
  }
  if (command === "serve" && !env.CTB_API_KEY) {
    // A common slip: the key typed into .env.example, which is only the template.
    const inExample = existsSync(".env.example") && /CTB_API_KEY=ctb_(?!live_your_key_here)\w+/.test(readFileSync(".env.example", "utf8"));
    throw new Error(
      inExample
        ? "Your key is in .env.example, but the app reads .env.local. Rename .env.example to .env.local (or copy it), then run this again."
        : "Put your CompareTheBricks API key in a file called .env.local as CTB_API_KEY=... (copy .env.example to start it).",
    );
  }
  return {
    // npm run dev:phone serves over https on your network, because phones only
    // open the camera on a secure page. The certificate is made on the spot, so
    // the phone warns about it once.
    plugins: mode === "phone" ? [react(), basicSsl()] : [react()],
    server: {
      proxy: {
        "/ctb": {
          target: "https://api.comparethebricks.com/v1",
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/ctb/, ""),
          headers: { Authorization: `Bearer ${env.CTB_API_KEY}` },
        },
      },
    },
  };
});
