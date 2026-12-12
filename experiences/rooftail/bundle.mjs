import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

// Read only the trusted source template. Both editions run exactly the same modules in order.
export async function bundleRooftail({ offline = false } = {}) {
  const read = (file) => readFile(join(process.cwd(), 'experiences/rooftail', file), 'utf8')
  const [template, css] = await Promise.all([read('index.html'), read('style.css')])
  const scripts = /<script src="((?:\.\.\/arcade\/)?[\w-]+\.js)"><\/script>/g
  const sources = await Promise.all([...template.matchAll(scripts)].map(([, name]) => read(name)))
  let i = 0
  const html = template
    .replace(/<link rel="stylesheet" href="style\.css"\s*\/?>/, () => '<style>' + css + '</style>')
    .replace(scripts, () => '<script>' + sources[i++] + '</script>')
  if (!i || /<script src=|<link rel="stylesheet"/.test(html))
    throw Error('Missing Rooftail game assets')
  if (!offline) return html
  const files = [...new Set(html.match(/\/portfolio\/rooftail\/[\w-]+\.mp3/g))]
  let standalone = html
  for (const file of files) {
    const data = await readFile(join(process.cwd(), 'public', file))
    standalone = standalone.replaceAll(file, 'data:audio/mpeg;base64,' + data.toString('base64'))
  }
  return standalone
    .replaceAll('href="/arcade"', 'href="https://buildwithtreez.com/arcade"')
    .replace('href="/favicon.ico"', 'href="data:,"')
}
