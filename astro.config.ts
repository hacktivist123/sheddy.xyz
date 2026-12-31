import { unified } from "@astrojs/markdown-remark";
import mdx from "@astrojs/mdx";

import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";
import { createRequestFromNodeRequest, writeResponse } from "astro/app/node";
import { loadEnv } from "vite";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { localGuestbook } from "./dev/local-guestbook.ts";
import { notesApi } from "./api/notes.ts";
import { localActivity } from "./dev/local-activity.ts";
import contact from "./api/contact.ts";
import { remarkReadingTime } from "./remark-reading-time.ts";

// Vercel runs root API functions in production. Serve the same handler locally.
function serveApi(server: import("vite").ViteDevServer) {
  const env = loadEnv(server.config.mode, server.config.root, [
    "RESEND_",
    "CONTACT_",
    "ANALYTICS_PASSWORD",
  ]);
  for (const name of ["ANALYTICS_PASSWORD", "RESEND_API_KEY", "CONTACT_FROM", "CONTACT_TO"]) {
    if (env[name]) process.env[name] ??= env[name];
  }
  // Never write development messages to the live guestbook.
  // Astro also configures Vite during checks and builds. Only the dev
  // endpoint should open the persistent database.
  let notes: ReturnType<typeof notesApi> | undefined;
  function guestbook() {
    if (!notes) {
      mkdirSync(".astro", { recursive: true });
      const { db, store } = localGuestbook(process.env.NOTES_DEV_DIR || ".astro/guestbook-pg");
      notes = notesApi(store, "local");
      server.httpServer?.once("close", () => db.close());
    }
    return notes;
  }
  let activity: ReturnType<typeof localActivity> | undefined;
  server.middlewares.use(async (req, res, next) => {
    const path = req.url?.split("?")[0];
    if (path !== "/api/activity" && path !== "/api/contact" && path !== "/api/notes") return next();
    try {
      const request = createRequestFromNodeRequest(req, {
        bodySizeLimit: 8192,
      });
      if (path === "/api/activity") {
        if (!activity) {
          mkdirSync(".astro", { recursive: true });
          activity = localActivity(".astro/activity-pg");
          server.httpServer?.once("close", () => activity?.db.close());
        }
        await writeResponse(await activity.handle(request), res);
        return;
      }
      const response = path === "/api/notes"
        ? await guestbook()(request, req.socket.remoteAddress ?? "local")
        : await contact.fetch(request);
      await writeResponse(response, res);
    } catch (error) {
      next(error);
    }
  });
}

// https://astro.build/config
export default defineConfig({
  devToolbar: { enabled: false },
  site: "https://www.sheddy.xyz",
  markdown: {
    processor: unified({ remarkPlugins: [remarkReadingTime] }),
  },
  prefetch: {
    prefetchAll: false,
    defaultStrategy: "hover",
  },
  integrations: [
    {
      name: "switzer",
      hooks: {
        async "astro:config:setup"({ config }) {
          // Self-host the official font without redistributing it in the repository.
          const file = new URL("home/fonts/switzer.woff2", config.publicDir);
          if (existsSync(file)) return;
          const response = await fetch(
            "https://cdn.fontshare.com/wf/HJHZ26OECMTXRH7JXPFC7EVIHDSLT2RA/LJRNLR7WCPF3PY3SZ7B2LHNUTQMFNCHL/4MCJYGQDIOOXHWSIIB2OYNDBEALJSOGN.woff2",
          );
          if (!response.ok) throw new Error(`Switzer download failed: ${response.status}`);
          const font = Buffer.from(await response.arrayBuffer());
          if (font.toString("ascii", 0, 4) !== "wOF2") throw new Error("Invalid Switzer font");
          writeFileSync(file, font);
        },
      },
    },
    react(),
    mdx(),
    {
      name: "local-prototypes",
      hooks: {
        "astro:config:setup"({ command, injectRoute }) {
          if (command !== "dev") return;
          for (const name of ["between-the-lines", "reader", "work"]) {
            injectRoute({
              pattern: "/prototypes/" + name,
              entrypoint: "./src/prototypes/pages/" + name + ".astro",
            });
          }
        },
      },
    },
  ],

  vite: {
    build: {
      rolldownOptions: {
        output: {
          // Cache Three's shared scene primitives separately from its WebGL renderer.
          codeSplitting: {
            groups: [{ name: "three-core", test: /\/three\/build\/three\.core\.js$/ }],
          },
        },
      },
    },
    plugins: [
      tailwindcss(),
      {
        name: "local-api",
        configureServer: serveApi,
      },
    ],
  },
});
