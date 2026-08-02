// Uses OCR.space's hosted OCR API (https://ocr.space/ocrapi) to extract
// text from scanned/image-only PDFs and from JPG/PNG uploads directly.
//
// Why a hosted API instead of a library like Tesseract.js run locally:
// running OCR ourselves would mean rendering PDF pages to images first,
// which needs native binaries (poppler/GraphicsMagick/canvas) that
// aren't available in Vercel's serverless environment. A plain HTTP
// call avoids all of that.
//
// Get a free API key at https://ocr.space/ocrapi/freekey (no credit
// card required, generous free tier) and set it as OCR_SPACE_API_KEY.

async function ocrBuffer(
  buffer,
  filename = 'upload',
  mimeType = 'application/pdf'
) {

  const apiKey = process.env.OCR_SPACE_API_KEY;

  if (!apiKey) {
    throw new Error(
      'OCR_SPACE_API_KEY is not set'
    );
  }

  const formData = new FormData();

  formData.append(
    'file',
    new Blob([buffer], { type: mimeType }),
    filename
  );

  formData.append('apikey', apiKey);
  formData.append('OCREngine', '2'); // more accurate engine
  formData.append('scale', 'true');
  formData.append('isTable', 'true');

  const response = await fetch(
    'https://api.ocr.space/parse/image',
    {
      method: 'POST',
      body: formData,
    }
  );

  const data = await response.json();

  if (data.IsErroredOnProcessing) {

    const message = Array.isArray(data.ErrorMessage)
      ? data.ErrorMessage.join('; ')
      : (data.ErrorMessage || 'OCR failed');

    throw new Error(message);

  }

  const text = (data.ParsedResults || [])
    .map((result) => result.ParsedText)
    .join('\n')
    .trim();

  if (!text) {
    throw new Error('OCR returned no readable text');
  }

  return text;

}

module.exports = { ocrBuffer };
