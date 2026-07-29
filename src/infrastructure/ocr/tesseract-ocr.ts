import { createWorker, type Worker } from 'tesseract.js'
import type { OcrService } from '../../application/ports'

export type WorkerFactory = () => Promise<Worker>

export class TesseractOcrService implements OcrService {
  constructor(private readonly create: WorkerFactory = () => createWorker('por')) {}

  async recognize(image: File): Promise<string> {
    const worker = await this.create()

    try {
      const result = await worker.recognize(image)
      return result.data.text
    } finally {
      await worker.terminate()
    }
  }
}
