const esbuild = require("esbuild");

esbuild.build({
  entryPoints: ["src/server.ts"],
  bundle: true,
  platform: "node",
  target: "node20",
  outfile: "dist/server.js",
  external: ["@prisma/client", "prisma"],
  sourcemap: true,
}).catch(() => process.exit(1));