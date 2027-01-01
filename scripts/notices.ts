import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const output = 'THIRD_PARTY_NOTICES.md'
const read = (path: string) => readFileSync(path, 'utf8').replace(/\r\n?/g, '\n')
const normalize = (s: string) => s.replace(/[ \t]+$/gm, '').trim()
type Entry = { version: string; license: string; dev?: boolean }

// These notices require source review because npm omits the text or bundles other code.
const reviewed: Record<string, string> = {
  phaser: '4.0.0',
  'grid-engine': '2.55.1',
  'tiled-property-flattener': '1.1.1',
  lodash: '4.18.1',
  mnemonist: '0.40.8',
  obliterator: '2.0.5',
  rxjs: '7.8.2',
  tslib: '2.9.1',
  '@polka/url': '1.0.0-next.29',
  sirv: '3.0.2',
  stackback: '0.0.2',
  fsevents: '2.3.3',
  'napi-windows-process-start-time': '0.1.0',
}

function inventory(lock: Record<string, Entry>, dev: boolean) {
  const rows = ['| Package | Version | License |', '| --- | --- | --- |']
  const texts = new Map<string, string[]>()
  function add(label: string, text: string) {
    const body = normalize(text)
    if (!body || body.includes('~~~~')) throw Error('Review notice for ' + label)
    const labels = texts.get(body) ?? []
    labels.push(label)
    texts.set(body, labels)
  }
  for (const path of Object.keys(lock).sort()) {
    const entry = lock[path]
    if (!path || Boolean(entry.dev) !== dev) continue
    const name = path.split('node_modules/').pop()!
    const { version, license } = entry
    const id = name + '@' + version
    if (!license) throw Error('Review missing license for ' + id)
    rows.push('| [' + name + '](https://registry.npmjs.org/' + name.replace('/', '%2F') + '/' + version + ') | ' +
      version + ' | ' + license + ' |')
    const installed = existsSync(path)
    if (installed) {
      const pkg = JSON.parse(read(path + '/package.json'))
      if (pkg.name !== name || pkg.version !== version || pkg.license !== license)
        throw Error('Manifest mismatch for ' + id + '. Run npm ci.')
    }
    // Platform builds carry the same license as the parent of the same version.
    const family = name.startsWith('@rolldown/binding-') ? 'rolldown'
      : name.startsWith('lightningcss-') ? 'lightningcss' : undefined
    if (family) {
      const base = 'node_modules/' + family
      if (lock[base].version !== version || lock[base].license !== license ||
          (installed && normalize(read(path + '/LICENSE')) !== normalize(read(base + '/LICENSE'))))
        throw Error('Review platform license for ' + id)
      continue
    }
    if (name === 'fsevents' || name === 'napi-windows-process-start-time') {
      if (installed && !read('scripts/attributions.md').includes(normalize(read(path + '/LICENSE'))))
        throw Error('Review optional notice for ' + id)
      continue
    }
    if (!installed) throw Error('Missing ' + id + '. Run npm ci.')
    if (['@polka/url', 'sirv', 'tiled-property-flattener'].includes(name)) continue
    if (name === 'stackback') {
      add(id + ' · V8', read(path + '/formatstack.js').split('\n\n')[0].replace(/^\/\/ ?/gm, ''))
      continue
    }
    const files = readdirSync(path).filter(f => /^(licen[cs]e|notice|copying|copyright|thirdparty)/i.test(f))
    if (name === 'playwright' || name === 'playwright-core') {
      for (const file of readdirSync(path + '/lib', { recursive: true, encoding: 'utf8' })) {
        if (file.endsWith('.LICENSE')) files.push('lib/' + file.replaceAll('\\', '/'))
      }
    }
    if (!files.length) throw Error('No license text for ' + id)
    for (const file of files.sort()) add(id + ' · ' + file, read(path + '/' + file))
  }
  if (!dev) {
    // Include terms for build helpers that can become part of the browser output.
    const vite = read('node_modules/vite/LICENSE.md').split('# Licenses of bundled dependencies')[0]
    add('Vite core · module preload helper', vite.slice(vite.indexOf('MIT License')))
    add('Rolldown · generated helpers', read('node_modules/rolldown/LICENSE'))
    for (const [component, file, marker] of [
      ['Matter.js', 'physics/matter-js/lib/license.js', 'The MIT License'],
      ['Earcut', 'geom/polygon/Earcut.js', 'ISC License'],
      ['Simplify.js', 'geom/polygon/Simplify.js', 'Copyright (c) 2017'],
    ]) {
      const source = read('node_modules/phaser/src/' + file)
      const comment = source.match(/\/\*[\s\S]*?\*\//g)?.find(c => c.includes(marker))
      if (!comment) throw Error('Review Phaser notice for ' + component)
      add(component, comment.slice(2, -2).replace(/^\s*\* ?/gm, ''))
    }
  }
  const notices = [...texts].map(([body, labels]) =>
    '### ' + labels.join(', ') + '\n\n~~~~text\n' + body + '\n~~~~')
  return [rows.join('\n'), ...notices].join('\n\n')
}

export function notices(write = false) {
  const lock: Record<string, Entry> = JSON.parse(read('package-lock.json')).packages
  for (const [name, version] of Object.entries(reviewed)) {
    if (lock['node_modules/' + name]?.version !== version)
      throw Error('Review bundled code and scripts/attributions.md for ' + name)
  }
  const [runtime, tools] = read('scripts/attributions.md').split('## Tooling supplements')
  if (!tools) throw Error('Missing tooling notices')
  const intro = '# Third-party notices\n\n' +
    'Generated by npm run notices from package-lock.json, installed package texts and reviewed supplemental sources. ' +
    'Matching texts are shared. Each package link identifies the exact npm release.\n\n'
  const browser = intro + normalize(runtime) + '\n\n## Production dependency tree\n\n' + inventory(lock, false)
  const full = browser + '\n\n## Development and optional dependencies\n\n' +
    'The tools themselves are separate from the game. Rolldown and Lightning CSS platform bindings ' +
    'use the license of the corresponding parent package.\n\n' + normalize(tools) + '\n\n' + inventory(lock, true) + '\n'
  if (write) writeFileSync(output, full)
  else if (read(output) !== full) throw Error('Outdated ' + output + '. Run npm run notices and review the diff.')
  const license = read('LICENSE')
  const embedded = license + '\n' + browser
  if (/--!?>/.test(embedded)) throw Error('Unsafe HTML comment in runtime notices')
  return { license, full, embedded }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  notices(process.argv.includes('--write'))
  console.log(output + (process.argv.includes('--write') ? ' generated' : ' verified'))
}
