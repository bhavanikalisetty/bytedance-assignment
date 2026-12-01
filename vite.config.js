import { defineConfig, loadEnv } from "vite";
import { existsSync } from "node:fs";
import handler from "./api/studio.js";
export default defineConfig(({ mode }) => {
  for (const [k, v] of Object.entries({
    ...loadEnv(mode, process.cwd(), "DIRECTOR_"),
    ...loadEnv(mode, process.cwd(), "SEEDREAM_"),
  }))
    if (!process.env[k]) process.env[k] = v;
  return {
    define: {
      __PUBLIC_FILM_FILES__: JSON.stringify(
        [
          "vault.webp",
          "fen.webp",
          "wake.webp",
          "harbor-mix.m4a",
          "production-log.json",
          "iri.webp",
          "harbor.webp",
          "relay.webp",
          "ai-hunter.mp4",
          "treatment.pdf",
          "making-of.pdf",
        ].filter((name) =>
          existsSync(new URL("./public/film/" + name, import.meta.url)),
        ),
      ),
    },
    build: {
      rollupOptions: {
        input: { submission: "ai-film.html", walkthrough: "walkthrough.html", studio: "index.html", project: "project.html", moodboard: "moodboard.html", makingOf: "making-of.html" },
      },
    },
    optimizeDeps: { exclude: ["@ffmpeg/ffmpeg", "@ffmpeg/util"] },
    plugins: [
      {
        name: "local-studio-api",
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            if (/^\/mo(?:o)?dboard\/?(?:\?|$)/.test(req.url))
              req.url = "/moodboard.html";
            else if (/^\/ai-film\/?(?:\?|$)/.test(req.url))
              req.url = "/ai-film.html";
            else if (/^\/making-of\/walkthrough\/?(?:\?|$)/.test(req.url))
              req.url = "/walkthrough.html";
            else if (/^\/making-of\/?(?:\?|$)/.test(req.url))
              req.url = "/making-of.html";
            else if (/^\/create\/?(?:\?|$)/.test(req.url))
              req.url = "/index.html";
            else if (/^\/project\/ai-hunter\/?(?:\?|$)/.test(req.url))
              req.url = "/project.html";
            else if (req.url.split("?")[0] === "/AI-Hunter-Catch-the-Uranium.mp4")
              req.url = "/pier-nine/AI-Hunter-Pier-Nine.mp4";
            next();
          });
          server.middlewares.use("/api/studio", async (req, res) => {
            res.status = (n) => ((res.statusCode = n), res);
            res.json = (x) => {
              res.setHeader("Content-Type", "application/json");
              res.end(JSON.stringify(x));
            };
            try {
              let bytes = 0;
              const chunks = [];
              for await (const chunk of req) {
                bytes += chunk.length;
                if (bytes > 4100000)
                  return res
                    .status(413)
                    .json({ error: "Input references exceed 4 MB." });
                chunks.push(chunk);
              }
              req.body = JSON.parse(Buffer.concat(chunks).toString() || "{}");
              await handler(req, res);
            } catch {
              res.status(400).json({ error: "Invalid request body." });
            }
          });
        },
      },
    ],
  };
});
