import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import type { Plugin } from 'vite';

/** Every file under a folder, as absolute paths. */
function filesUnder(folder: string): string[] {
  return readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name));
}

/**
 * Writes `sw.js` with the list of files in this build and a version made from their contents, so
 * any change to the app or the guidance gives a new cache and removes the old one.
 */
export function serviceWorkerPlugin(): Plugin {
  let root = '';
  let publicDir = '';
  return {
    name: 'sankat-setu-service-worker',
    apply: 'build',
    enforce: 'post',
    configResolved(config) {
      root = config.root;
      publicDir = config.publicDir;
    },
    generateBundle(_options, bundle) {
      const template = readFileSync(join(root, 'build', 'sw.js'), 'utf8');
      const contents = new Map<string, string | Uint8Array>();
      for (const [name, file] of Object.entries(bundle)) {
        const path = name === 'index.html' ? '/' : `/${name}`;
        contents.set(path, file.type === 'chunk' ? file.code : file.source);
      }
      for (const file of filesUnder(publicDir)) {
        const path = `/${relative(publicDir, file).split(sep).join('/')}`;
        contents.set(path, readFileSync(file));
      }
      const paths = [...contents.keys()].sort();
      if (!paths.includes('/')) this.error('index.html is missing from the build.');
      const hash = createHash('sha256').update(template);
      for (const path of paths) hash.update(path).update(contents.get(path) ?? '');
      const source = template
        .replace('__VERSION__', hash.digest('hex').slice(0, 12))
        .replace('__FILES__', JSON.stringify(paths));
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}
