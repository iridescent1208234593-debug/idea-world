import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
const read = (p) => readFileSync(p, 'utf8').replaceAll('\r\n', '\n').trim()
const entries = Object.keys(JSON.parse(read('package.json')).dependencies).map((name) => {
  const dir = join('node_modules', name)
  const { version, repository } = JSON.parse(read(join(dir, 'package.json')))
  const licence = read(join(dir, name === 'minisearch' ? 'LICENSE.txt' : 'LICENSE'))
  return name + ' ' + version + '\n' + (repository.url || repository).replace(/^git\+/, '') + '\n\n' + licence
})
writeFileSync('THIRD-PARTY.txt', entries.join('\n\n--------------------------------\n\n') + '\n')
