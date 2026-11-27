import { createWorker, OEM } from 'tesseract.js'

// A dedicated parent worker lets closing the dialog stop recognition even during engine startup.
self.onmessage = async ({ data }: MessageEvent<Blob>) => {
  const assets = new URL('/ocr/', self.location.origin).href
  const failed = () => self.postMessage({ error: true })
  try {
    const engine = await createWorker('tha+eng', OEM.LSTM_ONLY, {
      workerPath: assets + 'worker.min.js',
      workerBlobURL: false,
      corePath: assets,
      langPath: assets,
      cacheMethod: 'none',
      errorHandler: failed,
    })
    const { data: result } = await engine.recognize(data)
    self.postMessage({ text: result.text.trim() })
  } catch { failed() }
}
