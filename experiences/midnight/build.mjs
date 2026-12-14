import { mkdir, writeFile } from 'node:fs/promises'
import { bundleMidnight } from './bundle.mjs'

await mkdir('build/midnight', { recursive: true })
const [html, shelf] = await Promise.all([
  bundleMidnight({ offline: true }),
  bundleMidnight({ offline: true, shelf: true }),
])
await writeFile('build/midnight/Midnight-Motor-Club.html', html)
await writeFile('build/midnight/drivers.html', shelf)
