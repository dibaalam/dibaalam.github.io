// Bundles tools/travel/src into assets/travel/js. Run after changing the map code: npm run travel:js
import fs from 'node:fs';
import { build } from 'esbuild';

fs.rmSync('assets/travel/js', { recursive: true, force: true }); // only ever holds this script's output
const { metafile } = await build({
  entryPoints: ['tools/travel/src/map.js', 'tools/travel/src/flags.js', 'tools/travel/src/book.js'], outdir: 'assets/travel/js', bundle: true, splitting: true, format: 'esm',
  minify: true, target: 'es2020', chunkNames: '[name]-[hash]', legalComments: 'eof', metafile: true
});
for (const [file, { bytes }] of Object.entries(metafile.outputs)) console.log(file, `${(bytes / 1024).toFixed(0)} KB`);
