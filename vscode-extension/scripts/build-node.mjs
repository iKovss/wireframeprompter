import { build } from 'esbuild';

const [entryPoint, outfile, external] = process.argv.slice(2);
if (!entryPoint || !outfile) {
  throw new Error(
    'Использование: node scripts/build-node.mjs <entry> <outfile> [external]',
  );
}

await build({
  entryPoints: [entryPoint],
  outfile,
  bundle: true,
  platform: 'node',
  format: 'cjs',
  target: 'node24',
  external: external ? [external] : [],
});
