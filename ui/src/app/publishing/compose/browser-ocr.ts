import { createWorker } from 'tesseract.js';

export async function readImageText(file: File): Promise<string> {
  const assets = new URL('ocr/', document.baseURI);
  const worker = await createWorker('eng', 1, {
    workerPath: new URL('worker.min.js', assets).href,
    corePath: new URL('tesseract-core-lstm.wasm.js', assets).href,
    langPath: assets.href,
    workerBlobURL: false,
  });
  try {
    return (await worker.recognize(file)).data.text;
  } finally {
    await worker.terminate();
  }
}
