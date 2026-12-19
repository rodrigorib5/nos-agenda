// Gera os ícones do PWA a partir da marca (ladrilho). Uso: node scripts/gerar-icones.mjs public/icons
import { chromium } from 'playwright'
const out = process.argv[2]
// ladrilho completo; "pad" = margem de cor da casca (maskable / apple)
const tile = (pad) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-pad} ${-pad} ${40 + 2 * pad} ${40 + 2 * pad}" width="100%" height="100%">
<rect x="${-pad}" y="${-pad}" width="${40 + 2 * pad}" height="${40 + 2 * pad}" fill="#1f4d3f"/>
<rect width="40" height="40" fill="#2c5e4f"/>
<path d="M0 0H17A17 17 0 0 1 0 17ZM40 40H23A17 17 0 0 1 40 23Z" fill="#3e6a8a"/>
<path d="M40 0V17A17 17 0 0 1 23 0ZM0 40V23A17 17 0 0 1 17 40Z" fill="#b5462f"/>
<path d="M20 4L36 20L20 36L4 20Z" fill="#d9a441"/><circle cx="20" cy="20" r="7" fill="#1f4d3f"/></svg>`
const badge = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="100%" height="100%">
<path d="M0 0H17A17 17 0 0 1 0 17ZM40 40H23A17 17 0 0 1 40 23ZM40 0V17A17 17 0 0 1 23 0ZM0 40V23A17 17 0 0 1 17 40Z" fill="#fff"/>
<path fill-rule="evenodd" d="M20 4L36 20L20 36L4 20ZM20 13a7 7 0 1 0 0 14a7 7 0 1 0 0-14Z" fill="#fff"/></svg>`
const jobs = [
  ['icon-192.png', 192, tile(0)],
  ['icon-512.png', 512, tile(0)],
  ['icon-maskable-512.png', 512, tile(10)],
  ['apple-touch-icon.png', 180, tile(4)],
  ['badge-96.png', 96, badge],
]
const b = await chromium.launch()
for (const [nome, px, svg] of jobs) {
  const p = await b.newPage({ viewport: { width: px, height: px } })
  await p.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`)
  await p.screenshot({ path: `${out}/${nome}`, omitBackground: true })
  await p.close()
}
await b.close()
