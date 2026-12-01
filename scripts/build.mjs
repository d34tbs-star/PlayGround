import { cp, mkdir, rm, writeFile } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const project = resolve(fileURLToPath(new URL('..', import.meta.url)))
const output = join(project, 'dist')
const manifestDir = resolve(process.env.OPENCODE_WEB_DIR || '/home/runner/work/_temp/omgithub-web')

await rm(output, { recursive: true, force: true })
await mkdir(output, { recursive: true })
await cp(join(project, 'index.html'), join(output, 'index.html'))
await cp(join(project, 'styles.css'), join(output, 'styles.css'))
await cp(join(project, 'src'), join(output, 'src'), { recursive: true })
await mkdir(manifestDir, { recursive: true })
await writeFile(join(manifestDir, 'deployment-output.json'), JSON.stringify({
  project,
  directory: output,
}, null, 2) + '\n')

console.log(`Built static site: ${output}`)
