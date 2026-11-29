// The app version, injected at build time from package.json by the Vite `define` in vite.config.ts
// (never read from process.env in the browser). Written into every export file and, from plan
// 06-04, into every confusion note. `typeof` keeps a plain Node import (a script, a test without
// the Vite config) from throwing a ReferenceError.
declare const __APP_VERSION__: string;

export const APP_VERSION: string = typeof __APP_VERSION__ === "string" ? __APP_VERSION__ : "0.0.0";
