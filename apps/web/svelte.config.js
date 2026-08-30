import adapter from "@sveltejs/adapter-static";

/** @type {import('@sveltejs/kit').Config} */
const config = {
  kit: {
    adapter: adapter({
      // /record/<slug> (P1 ⑭) renders client-side from verified release bytes;
      // one fallback shell serves every slug. The worker routes /record/* here.
      fallback: "record.html",
    }),
    prerender: {
      handleHttpError: ({ path, referer, message, fail }) => {
        fail(`link from ${referer} to ${path} is broken: ${message}`);
      },
    },
  },
};

export default config;
