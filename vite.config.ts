import { readFileSync } from 'node:fs'
import { defineConfig, type Plugin } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { notices } from './scripts/notices.ts'

function distributionLicenses(): Plugin {
  let embedded: string
  return {
    name: 'distribution-licenses',
    apply: 'build',
    buildStart() {
      const credits = notices()
      embedded = credits.embedded
      this.emitFile({ type: 'asset', fileName: 'LICENSE', source: credits.license })
      this.emitFile({ type: 'asset', fileName: 'THIRD_PARTY_NOTICES.md', source: credits.full })
      this.emitFile({ type: 'asset', fileName: 'README.md', source: readFileSync('docs/offline.md') })
    },
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        // Retain runtime terms even if only the portable file is distributed.
        return html + '\n<!--\n' + embedded + '\n-->\n'
      },
    },
  }
}

export default defineConfig({
  plugins: [viteSingleFile(), distributionLicenses()],
})
