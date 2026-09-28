import adapter from "@sveltejs/adapter-static";

/** @type {import('@sveltejs/kit').Config} */
const config = {
  kit: {
    adapter: adapter(),
    // Pages come from the dossier entries, one per fixture; doors and echoes point at routes
    // that later slices will build, so the crawler must not chase them yet.
    prerender: {
      crawl: false,
      // A build may hold no dossier of one kind (no years, or no place-eras); that route then
      // has no pages, which is not an error.
      handleUnseenRoutes: "ignore",
    },
  },
};

export default config;
