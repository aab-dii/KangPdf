import {
  PDFArray,
  PDFBool,
  PDFDict,
  PDFDocument,
  PDFName,
  PDFNumber,
  PDFRawStream,
  PDFStream,
  decodePDFRawStream,
} from 'pdf-lib';

export interface ExtractedImage {
  name: string;
  blob: Blob;
  pageNumber: number;
  width: number;
  height: number;
}

export interface ExtractImagesResult {
  images: ExtractedImage[];
  skipped: number;
  pageCount: number;
}

function nameOf(value: PDFName): string {
  return value.asString().replace(/^\//, '');
}

function getFilter(dict: PDFDict): string {
  const value = dict.lookupMaybe(PDFName.of('Filter'), PDFName);
  if (value) return nameOf(value);

  const filters = dict.lookupMaybe(PDFName.of('Filter'), PDFArray);
  if (filters && filters.size() > 0) {
    const first = filters.lookupMaybe(0, PDFName);
    if (first) return nameOf(first);
  }
  return 'none';
}

function getDimension(dict: PDFDict, key: string): number {
  const value = dict.lookupMaybe(PDFName.of(key), PDFNumber);
  return value ? value.asNumber() : 0;
}

function getColorComponents(dict: PDFDict): number {
  const colorSpace = dict.lookup(PDFName.of('ColorSpace'));
  if (!colorSpace) return 3;

  if (colorSpace instanceof PDFName) {
    const name = nameOf(colorSpace);
    if (name === 'DeviceGray' || name === 'CalGray') return 1;
    if (name === 'DeviceCMYK') return 4;
    return 3;
  }

  if (colorSpace instanceof PDFArray && colorSpace.size() > 0) {
    const family = colorSpace.lookupMaybe(0, PDFName);
    if (family) {
      const name = nameOf(family);
      if (name === 'ICCBased') {
        const profile = colorSpace.lookupMaybe(1, PDFStream);
        const n = profile?.dict.lookupMaybe(PDFName.of('N'), PDFNumber);
        if (n) return n.asNumber();
      }
      if (name === 'CalGray') return 1;
      if (name === 'CalRGB') return 3;
      if (name === 'Indexed') return -1;
      if (name === 'DeviceN') {
        const names = colorSpace.lookupMaybe(1, PDFArray);
        return names?.size() ?? 4;
      }
    }
  }

  return 3;
}

function sampleAt(data: Uint8Array, rowStart: number, index: number, bits: number): number {
  if (bits === 8) return data[rowStart + index] ?? 0;
  if (bits === 16) {
    const offset = rowStart + index * 2;
    return ((data[offset] ?? 0) << 8) | (data[offset + 1] ?? 0);
  }

  const bitPosition = index * bits;
  const byteIndex = rowStart + (bitPosition >> 3);
  const shift = 8 - bits - (bitPosition & 7);
  const mask = (1 << bits) - 1;
  return ((data[byteIndex] ?? 0) >> shift) & mask;
}

function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Gagal membuat gambar.'))),
      mime,
      quality,
    );
  });
}

async function rawStreamToPng(
  stream: PDFRawStream,
  dict: PDFDict,
  width: number,
  height: number,
): Promise<Blob> {
  const decoded = decodePDFRawStream(stream).decode();
  const components = getColorComponents(dict);
  const bits = getDimension(dict, 'BitsPerComponent') || 8;

  if (components <= 0) {
    throw new Error('Color space gambar tidak didukung.');
  }

  const rowBytes = Math.ceil((width * components * bits) / 8);
  const maxSample = (1 << Math.min(bits, 16)) - 1;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas tidak tersedia.');

  const imageData = context.createImageData(width, height);

  for (let y = 0; y < height; y++) {
    const rowStart = y * rowBytes;

    for (let x = 0; x < width; x++) {
      const pixelStart = x * components;
      const values: number[] = [];

      for (let c = 0; c < components; c++) {
        const sample = sampleAt(decoded, rowStart, pixelStart + c, bits);
        values.push(Math.round((sample / maxSample) * 255));
      }

      let r = 0;
      let g = 0;
      let b = 0;

      if (components === 1) {
        r = g = b = values[0];
      } else if (components === 3) {
        [r, g, b] = values;
      } else if (components === 4) {
        const [c, m, yy, k] = values;
        r = Math.round(255 * (1 - c / 255) * (1 - k / 255));
        g = Math.round(255 * (1 - m / 255) * (1 - k / 255));
        b = Math.round(255 * (1 - yy / 255) * (1 - k / 255));
      } else {
        r = g = b = values[0] ?? 0;
      }

      const offset = (y * width + x) * 4;
      imageData.data[offset] = r;
      imageData.data[offset + 1] = g;
      imageData.data[offset + 2] = b;
      imageData.data[offset + 3] = 255;
    }
  }

  context.putImageData(imageData, 0, 0);
  return canvasToBlob(canvas, 'image/png');
}

export async function extractImagesFromPdf(
  file: File,
  onProgress?: (message: string, percent: number) => void,
): Promise<ExtractImagesResult> {
  const buffer = await file.arrayBuffer();
  const pdfDoc = await PDFDocument.load(buffer.slice(0), { ignoreEncryption: true });
  const pageCount = pdfDoc.getPageCount();
  const images: ExtractedImage[] = [];
  const seenImageRefs = new Set<string>();
  let skipped = 0;
  let imageIndex = 0;

  const collectFromResources = async (
    resources: PDFDict | undefined,
    pageNumber: number,
    depth: number,
  ): Promise<void> => {
    if (!resources || depth > 6) return;
    const xObjects = resources.lookupMaybe(PDFName.of('XObject'), PDFDict);
    if (!xObjects) return;

    for (const [key, rawValue] of xObjects.asMap().entries()) {
      const object = pdfDoc.context.lookup(rawValue as any);
      if (!(object instanceof PDFStream)) continue;

      const subtype = object.dict.lookupMaybe(PDFName.of('Subtype'), PDFName);
      if (!subtype) continue;
      const subtypeName = nameOf(subtype);

      if (subtypeName === 'Form') {
        const formResources = object.dict.lookupMaybe(PDFName.of('Resources'), PDFDict);
        await collectFromResources(formResources, pageNumber, depth + 1);
        continue;
      }

      if (subtypeName !== 'Image') continue;
      const imageMask = object.dict.lookupMaybe(PDFName.of('ImageMask'), PDFBool);
      if (imageMask?.asBoolean()) {
        skipped++;
        continue;
      }

      const width = getDimension(object.dict, 'Width');
      const height = getDimension(object.dict, 'Height');
      if (width <= 0 || height <= 0) {
        skipped++;
        continue;
      }

      const objectRef = pdfDoc.context.getObjectRef(object);
      const refKey = objectRef ? objectRef.toString() : `${pageNumber}-${key.asString()}`;
      if (seenImageRefs.has(refKey)) continue;
      seenImageRefs.add(refKey);

      const filter = getFilter(object.dict);
      imageIndex++;

      try {
        let blob: Blob;
        let extension: string;

        if (filter === 'DCTDecode') {
          blob = new Blob([object.getContents() as BlobPart], { type: 'image/jpeg' });
          extension = 'jpg';
        } else if (filter === 'JPXDecode') {
          blob = new Blob([object.getContents() as BlobPart], { type: 'image/jp2' });
          extension = 'jp2';
        } else {
          const raw = object instanceof PDFRawStream
            ? object
            : PDFRawStream.of(object.dict, object.getContents());
          blob = await rawStreamToPng(raw, object.dict, width, height);
          extension = 'png';
        }

        images.push({
          name: `hal-${String(pageNumber).padStart(3, '0')}-gambar-${String(imageIndex).padStart(2, '0')}.${extension}`,
          blob,
          pageNumber,
          width,
          height,
        });
      } catch {
        skipped++;
      }
    }
  };

  for (let i = 0; i < pageCount; i++) {
    onProgress?.(`Memindai gambar halaman ${i + 1}/${pageCount}...`, Math.round((i / pageCount) * 100));
    const page = pdfDoc.getPage(i);
    const resources = page.node.Resources();
    await collectFromResources(resources, i + 1, 0);
  }

  onProgress?.('Selesai.', 100);
  return { images, skipped, pageCount };
}
