import adapter from "@sveltejs/adapter-static";

/** @type {import('@sveltejs/kit').Config} */
const config = {
  kit: {
    adapter: adapter(),
    // Pages come from the dossier entries, one per fixture; doors and echoes point at routes
    // that later slices will build, so the crawler must not chase them yet.
    prerender: {
      crawl: false,
    },
  },
};

export default config;
