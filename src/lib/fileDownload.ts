interface NativeFileBridge {
  saveBase64File: (base64Data: string, fileName: string, mimeType: string) => string;
}

function getNativeFileBridge(): NativeFileBridge | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as { SarprasFileBridge?: NativeFileBridge };
  return win.SarprasFileBridge ?? null;
}

function uint8ArrayToBase64(bytes: Uint8Array): string {
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

export function saveBytesFile(
  data: Uint8Array | ArrayBuffer,
  filename: string,
  mimeType: string
): { location: string } {
  const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
  const bridge = getNativeFileBridge();

  if (bridge) {
    const base64 = uint8ArrayToBase64(bytes);
    const rawRes = bridge.saveBase64File(base64, filename, mimeType);
    try {
      const parsed = JSON.parse(rawRes) as { ok?: boolean; location?: string; error?: string };
      if (!parsed.ok) {
        throw new Error(parsed.error || 'Gagal menyimpan file di perangkat Android.');
      }
      return { location: parsed.location || `Download/MAS.T3R/${filename}` };
    } catch (err) {
      if (err instanceof Error && !err.message.includes('JSON')) {
        throw err;
      }
      return { location: `Download/MAS.T3R/${filename}` };
    }
  }

  const exactBuffer = bytes.slice().buffer;
  const blob = new Blob([exactBuffer], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  window.setTimeout(() => {
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, 10000);

  return { location: filename };
}

export function saveDataUrlFile(
  dataUrl: string,
  filename: string,
  mimeType = 'image/png'
): { location: string } {
  const bridge = getNativeFileBridge();
  if (bridge) {
    const rawRes = bridge.saveBase64File(dataUrl, filename, mimeType);
    try {
      const parsed = JSON.parse(rawRes) as { ok?: boolean; location?: string; error?: string };
      if (!parsed.ok) {
        throw new Error(parsed.error || 'Gagal menyimpan file di perangkat Android.');
      }
      return { location: parsed.location || `Download/MAS.T3R/${filename}` };
    } catch (err) {
      if (err instanceof Error && !err.message.includes('JSON')) {
        throw err;
      }
      return { location: `Download/MAS.T3R/${filename}` };
    }
  }

  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  window.setTimeout(() => {
    document.body.removeChild(link);
  }, 10000);

  return { location: filename };
}

export function saveTextFile(
  content: string,
  filename: string,
  mimeType = 'application/json'
): { location: string } {
  const encoder = new TextEncoder();
  return saveBytesFile(encoder.encode(content), filename, mimeType);
}
