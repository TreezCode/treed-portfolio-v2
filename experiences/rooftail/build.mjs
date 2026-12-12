import { mkdir, writeFile } from 'node:fs/promises'
import { bundleRooftail } from './bundle.mjs'

const html = await bundleRooftail({ offline: true })
await mkdir('build/rooftail', { recursive: true })
await writeFile('build/rooftail/Afterlight.html', html)
