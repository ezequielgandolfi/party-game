import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { context } from 'esbuild';

const define = { __VERSION__: JSON.stringify(process.env.APP_VERSION ?? 'dev') };
/** Another folder lets several copies run side by side. */
const out = process.env.OUT_DIR ?? 'dist';
const watch = process.argv.includes('--watch');
rmSync(out, { recursive: true, force: true });
mkdirSync(`${out}/web/fonts`, { recursive: true });

const copyPublic = () => cpSync('public', `${out}/web`, { recursive: true });
copyPublic();
for (const [pkg, file] of [
  ['chango', 'chango-latin-400-normal'],
  ['grandstander', 'grandstander-latin-600-normal'],
  ['grandstander', 'grandstander-latin-800-normal'],
]) {
  cpSync(`node_modules/@fontsource/${pkg}/files/${file}.woff2`, `${out}/web/fonts/${file}.woff2`);
}

// Its licence asks for a copy next to the words, which are inside server.js.
cpSync('src/games/words/COPYRIGHT.txt', `${out}/word-list-copyright.txt`);

let child;
const restart = {
  name: 'restart',
  setup(build) {
    build.onEnd(({ errors }) => {
      if (!watch || errors.length) return;
      child?.kill();
      child = spawn('node', [`${out}/server.js`], { stdio: 'inherit' });
    });
  },
};

const web = await context({
  entryPoints: { tv: 'src/client/tv/main.ts', phone: 'src/client/phone/main.ts', voice: 'src/client/voice/main.ts' },
  bundle: true,
  minify: !watch,
  define,
  target: 'chrome69',
  external: ['/fonts/*'],
  outdir: `${out}/web`,
  plugins: [{ name: 'public', setup: (b) => b.onEnd(copyPublic) }],
});
const server = await context({
  entryPoints: { server: 'src/server/index.ts', 'voice-worker': 'src/server/voice/worker.ts' },
  bundle: true,
  platform: 'node',
  format: 'esm',
  define,
  // Bundles the dependencies too, so releases don't need npm. They're CommonJS and call require().
  banner: { js: "import { createRequire as makeRequire } from 'node:module'; const require = makeRequire(import.meta.url);" },
  outdir: out,
  plugins: [restart],
});

await web.rebuild();
await server.rebuild();
if (watch) {
  await web.watch();
  await server.watch();
} else {
  await web.dispose();
  await server.dispose();
}
