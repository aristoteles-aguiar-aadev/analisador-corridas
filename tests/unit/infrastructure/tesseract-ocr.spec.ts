import { describe, expect, it, vi } from 'vitest'
import { TesseractOcrService } from '../../../src/infrastructure/ocr/tesseract-ocr'

describe('TesseractOcrService', () => {
  it('encerra o worker depois do OCR', async () => {
    const terminate = vi.fn().mockResolvedValue(undefined)
    const worker = {
      recognize: vi.fn().mockResolvedValue({ data: { text: 'Uber R$ 20,00' } }),
      terminate,
    }
    const service = new TesseractOcrService(async () => worker as never)

    const text = await service.recognize(new File(['image'], 'offer.png', { type: 'image/png' }))

    expect(text).toBe('Uber R$ 20,00')
    expect(terminate).toHaveBeenCalledOnce()
  })

  it('encerra o worker quando o reconhecimento falha', async () => {
    const terminate = vi.fn().mockResolvedValue(undefined)
    const worker = {
      recognize: vi.fn().mockRejectedValue(new Error('ocr failure')),
      terminate,
    }
    const service = new TesseractOcrService(async () => worker as never)

    await expect(service.recognize(new File(['image'], 'offer.png'))).rejects.toThrow('ocr failure')
    expect(terminate).toHaveBeenCalledOnce()
  })
})
