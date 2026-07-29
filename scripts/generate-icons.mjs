import { mkdir } from 'node:fs/promises'
import sharp from 'sharp'

await mkdir('public/icons', { recursive: true })

for (const size of [180, 192, 512]) {
  await sharp('public/icon.svg')
    .resize(size, size)
    .png()
    .toFile(`public/icons/icon-${size}.png`)
}
