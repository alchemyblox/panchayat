export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read media file.'));
      }
    };
    reader.onerror = () => reject(reader.error || new Error('Failed to read media file.'));
    reader.readAsDataURL(blob);
  });
}

function canvasToJpegBlob(
  img: HTMLImageElement,
  maxDimension: number,
  quality: number
): Promise<Blob | null> {
  let { width, height } = img;
  if (width > maxDimension || height > maxDimension) {
    if (width >= height) {
      height = Math.max(1, Math.round((height * maxDimension) / width));
      width = maxDimension;
    } else {
      width = Math.max(1, Math.round((width * maxDimension) / height));
      height = maxDimension;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return Promise.resolve(null);
  ctx.drawImage(img, 0, 0, width, height);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/jpeg', quality);
  });
}

export async function compressPhotoFile(
  file: File,
  maxDimension = 900,
  quality = 0.72,
  maxBytes = 280 * 1024
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = async () => {
      URL.revokeObjectURL(objectUrl);
      try {
        let currentDim = maxDimension;
        let currentQuality = quality;
        let bestBlob = await canvasToJpegBlob(img, currentDim, currentQuality);

        for (let attempt = 0; attempt < 4 && bestBlob && bestBlob.size > maxBytes; attempt++) {
          currentQuality = Math.max(0.38, currentQuality - 0.12);
          currentDim = Math.max(480, Math.round(currentDim * 0.8));
          const nextBlob = await canvasToJpegBlob(img, currentDim, currentQuality);
          if (nextBlob) {
            bestBlob = nextBlob;
          }
        }

        resolve(bestBlob || file);
      } catch {
        resolve(file);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not load photo.'));
    };

    img.src = objectUrl;
  });
}
