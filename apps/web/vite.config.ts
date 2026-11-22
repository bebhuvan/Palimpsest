import adapter from "@sveltejs/adapter-static";
import { sveltekit } from "@sveltejs/kit/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [
    sveltekit({
      adapter: adapter({
        pages: "build",
        assets: "build",
        strict: true,
      }),
      // Strict CSP as a <meta> tag on every prerendered page, with hashes for SvelteKit's own
      // inline boot script. Images may come only from the four open-access hosts in the data.
      csp: {
        mode: "hash",
        directives: {
          "default-src": ["self"],
          "script-src": ["self"],
          "style-src": ["self", "unsafe-inline"],
          "img-src": [
            "self",
            "data:",
            "blob:",
            "https://thumb.wikimedia.org",
            "https://upload.wikimedia.org",
            "https://images.metmuseum.org",
            "https://openaccess-cdn.clevelandart.org",
          ],
          "font-src": ["self"],
          "connect-src": ["self"],
          "worker-src": ["self", "blob:"],
          "object-src": ["none"],
          "base-uri": ["self"],
          "form-action": ["self"],
        },
      },
    }),
  ],
});
