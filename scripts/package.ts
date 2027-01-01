import { strict as assert } from 'node:assert'
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync } from 'node:fs'
import { notices } from './notices.ts'

const { name, version } = JSON.parse(readFileSync('package.json', 'utf8'))
const { license, full, embedded } = notices()
const html = readFileSync('dist/index.html', 'utf8')
assert(html.includes('<!--\n' + embedded + '\n-->'), 'Missing embedded license text')
const files = {
  'index.html': html,
  LICENSE: license,
  'THIRD_PARTY_NOTICES.md': full,
  'README.md': readFileSync('docs/offline.md', 'utf8'),
}
const archive = 'releases/' + name + '-' + version + '.tar.gz'
mkdirSync('releases', { recursive: true })
execFileSync('tar', ['-czf', archive, '-C', 'dist', ...Object.keys(files)])
const members = execFileSync('tar', ['-tzf', archive], { encoding: 'utf8' }).trim().split(/\r?\n/)
assert.deepEqual(members.sort(), Object.keys(files).sort())
for (const [path, expected] of Object.entries(files)) {
  const actual = execFileSync('tar', ['-xOzf', archive, path], { maxBuffer: 8 * 1024 ** 2 })
  assert(actual.equals(Buffer.from(expected)), 'Incorrect archive member ' + path)
}
console.log('Verified ' + archive)
