import adapter from "@sveltejs/adapter-static";

/** @type {import('@sveltejs/kit').Config} */
const config = {
  kit: {
    adapter: adapter(),
    prerender: {
      handleHttpError: ({ path, referer, message, fail }) => {
        // Dream-phase allowance (P0a ②): /year/1543 renders doors to /record/*,
        // whose pages arrive in P1. Every other broken prerender link still fails
        // the build. Delete this handler once record routes exist.
        if (path?.startsWith("/record/")) {
          console.warn(`prerender: unresolved door ${path} (linked from ${referer})`);
          return;
        }
        fail(`link from ${referer} to ${path} is broken: ${message}`);
      },
    },
  },
};

export default config;
