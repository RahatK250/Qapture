/* global TesseractCore, self, DecompressionStream, Response */
// Runs in a disposable classic worker after the locally packaged Tesseract core.
self.onmessage = async ({ data: { png, models, mode } }) => {
  try {
    const core = await TesseractCore({ TesseractProgress() {} })
    for (const { language, compressed } of models) {
      const stream = compressed.stream().pipeThrough(new DecompressionStream('gzip'))
      const bytes = await new Response(stream).arrayBuffer()
      core.FS.writeFile(language + '.traineddata', new Uint8Array(bytes))
    }
    const api = new core.TessBaseAPI()
    if (api.Init(null, 'tha+eng', 1, null) !== 0) throw Error('Model initialization failed')
    core.FS.writeFile('/input', new Uint8Array(await png.arrayBuffer()))
    if (api.SetImageFile(1, 0) !== 0) throw Error('Image decoding failed')
    api.SetVariable('tessedit_pageseg_mode', mode)
    const text = api.GetUTF8Text().trim()
    self.postMessage({ text })
  } catch { self.postMessage({ error: true }) }
}
