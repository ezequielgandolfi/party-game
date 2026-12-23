import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { context } from 'esbuild';

const watch = process.argv.includes('--watch');
rmSync('dist', { recursive: true, force: true });
mkdirSync('dist/web/fonts', { recursive: true });

const copyPublic = () => cpSync('public', 'dist/web', { recursive: true });
copyPublic();
for (const [pkg, file] of [
  ['chango', 'chango-latin-400-normal'],
  ['grandstander', 'grandstander-latin-600-normal'],
  ['grandstander', 'grandstander-latin-800-normal'],
]) {
  cpSync(`node_modules/@fontsource/${pkg}/files/${file}.woff2`, `dist/web/fonts/${file}.woff2`);
}

let child;
const restart = {
  name: 'restart',
  setup(build) {
    build.onEnd(({ errors }) => {
      if (!watch || errors.length) return;
      child?.kill();
      child = spawn('node', ['dist/server.js'], { stdio: 'inherit' });
    });
  },
};

const web = await context({
  entryPoints: { tv: 'src/client/tv/main.ts', phone: 'src/client/phone/main.ts' },
  bundle: true,
  minify: !watch,
  target: 'chrome69',
  external: ['/fonts/*'],
  outdir: 'dist/web',
  plugins: [{ name: 'public', setup: (b) => b.onEnd(copyPublic) }],
});
const server = await context({
  entryPoints: { server: 'src/server/index.ts' },
  bundle: true,
  platform: 'node',
  format: 'esm',
  packages: 'external',
  outdir: 'dist',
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
