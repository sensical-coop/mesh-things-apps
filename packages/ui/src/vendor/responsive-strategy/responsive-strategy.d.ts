// Types for the part of responsive-strategy.js the apps call. The .js and .css files are copied unchanged from
// github.com/batuhankarasakal/Skills (skills/responsive-strategy/scripts); replace them whole to update.

/** Keeps `--rs-kb` (the on-screen keyboard's height), `--rs-vvh` and `data-rs-keyboard` current on `<html>`. */
export declare function viewport(): { keyboard: () => number; destroy: () => void };
