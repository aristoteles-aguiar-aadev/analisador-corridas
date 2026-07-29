import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('PWA metadata', () => {
  it('declara nome, cor de fundo e apple touch icon', () => {
    const html = readFileSync(new URL('../../../index.html', import.meta.url), 'utf8')

    expect(html).toContain('apple-mobile-web-app-capable')
    expect(html).toContain('/icons/icon-180.png')
    expect(html).toContain('#fff7ef')
  })

  it('configura atualização automática e cache dos recursos de OCR', () => {
    const config = readFileSync(new URL('../../../vite.config.ts', import.meta.url), 'utf8')

    expect(config).toContain("registerType: 'autoUpdate'")
    expect(config).toContain("cacheName: 'tesseract-assets'")
    expect(config).toContain("name: 'Analisador de Corridas'")
  })
})
