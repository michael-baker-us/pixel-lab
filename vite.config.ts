import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Keep the runtime licenses with the portable build.
const licenses = [
  'phaser/LICENSE.md',
  'eventemitter3/LICENSE',
  'grid-engine/LICENSE',
  'rxjs/LICENSE.txt',
  'tslib/LICENSE.txt',
  'mnemonist/LICENSE.txt',
  'obliterator/LICENSE.txt',
  '@fontsource/jersey-10/LICENSE',
].map((file) => file + '\n' + readFileSync('node_modules/' + file, 'utf8'))
// This package declares MIT in its manifest but ships without a license file.
const mit = readFileSync('node_modules/phaser/LICENSE.md', 'utf8')
licenses.push(
  'tiled-property-flattener (MIT) — Chen Ruihan (rui-han-crh)\n' +
    mit.slice(mit.indexOf('Permission is hereby granted')),
)
export default defineConfig({
  plugins: [
    viteSingleFile(),
    {
      name: 'runtime-licenses',
      apply: 'build',
      transformIndexHtml(html) {
        return html + '\n<!--\n' + licenses.join('\n\n').replaceAll('-->', '--&gt;') + '\n-->\n'
      },
    },
  ],
})
