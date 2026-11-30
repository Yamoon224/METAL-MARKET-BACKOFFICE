/** Server-safe constants shared by the appearance store (client) and the root layout (server). */
export const APPEARANCE_VARS_KEY = 'mm-appearance-vars'

/**
 * Runs before first paint (inlined in <head>) so a saved look never flashes the default one.
 * Kept dependency-free: it only replays the precomputed CSS variables.
 */
export const APPEARANCE_BOOT_SCRIPT = `try{var v=JSON.parse(localStorage.getItem('${APPEARANCE_VARS_KEY}')||'null');if(v){var s=document.documentElement.style;for(var k in v)s.setProperty(k,v[k])}}catch(e){}`
