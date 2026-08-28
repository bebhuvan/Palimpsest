import * as universal from '../entries/pages/_layout.ts.js';

export const index = 0;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/_layout.svelte.js')).default;
export { universal };
export const universal_id = "src/routes/+layout.ts";
export const imports = ["_app/immutable/nodes/0.BNkmgjs4.js","_app/immutable/chunks/BNOpaNGg.js","_app/immutable/chunks/D102OdzZ.js","_app/immutable/chunks/DiEC2n-0.js"];
export const stylesheets = ["_app/immutable/assets/0.vV7MRSaY.css"];
export const fonts = [];
