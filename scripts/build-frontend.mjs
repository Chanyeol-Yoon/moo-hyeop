import { cp, mkdir, rm } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execSync } from 'node:child_process'

const __dirname = dirname(fileURLToPath(import.meta.url))
const backendRoot = resolve(__dirname, '..')
const frontendRoot = resolve(backendRoot, '..', 'frontend')
const frontendDist = resolve(frontendRoot, 'dist')
const backendDist = resolve(backendRoot, 'dist')

execSync('npm run build', {
  cwd: frontendRoot,
  stdio: 'inherit',
  shell: true,
})

await rm(backendDist, { recursive: true, force: true })
await mkdir(resolve(backendDist, 'standalone', '.next'), { recursive: true })

await cp(resolve(frontendDist, 'standalone'), resolve(backendDist, 'standalone'), {
  recursive: true,
})

await cp(resolve(frontendDist, 'static'), resolve(backendDist, 'standalone', '.next', 'static'), {
  recursive: true,
})

await cp(resolve(frontendRoot, 'public'), resolve(backendDist, 'standalone', 'public'), {
  recursive: true,
})