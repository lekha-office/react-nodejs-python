// @ts-check
/**
 * Cross-platform, WebView-safe file download service.
 */

/** @returns {boolean} */
export function isWebViewOrIOS() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isIOS = /iPad|iPhone|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (isIOS) return true;
  return /(FBAN|FBAV|Instagram|Line|Twitter|Snapchat|MicroMessenger|WeChat|WebView|wv|Android.*Version\/[0-9.]*\s+Chrome\/[0-9.]*\s+Mobile)/i.test(
    ua
  );
}

/**
 * @param {string} dataUrl
 * @returns {Blob}
 */
export function dataUrlToBlob(dataUrl) {
  const comma = dataUrl.indexOf(',');
  const meta = comma >= 0 ? dataUrl.slice(0, comma) : '';
  const raw = comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl;
  const mime = (meta.match(/data:([^;]+)/) || [])[1] || 'application/octet-stream';
  const isNonBase64 = meta.startsWith('data:') && !meta.includes(';base64');

  if (isNonBase64) {
    return new Blob([decodeURIComponent(raw)], { type: mime });
  }

  const bin = atob(raw);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

export class DownloadService {
  /**
   * @param {string | Blob} source
   * @returns {Promise<Blob>}
   */
  async resolveBlob(source) {
    if (typeof source !== 'string') {
      return source;
    }
    if (source.startsWith('data:')) {
      return dataUrlToBlob(source);
    }
    const response = await fetch(source);
    if (!response.ok) {
      throw new Error(`Download failed (${response.status})`);
    }
    return response.blob();
  }

  /**
   * @param {Blob} blob
   * @param {string} [filename]
   */
  async downloadAnchor(blob, filename = '') {
    if (typeof document === 'undefined' || !document.body) return;
    const ext = blob.type.split('/')[1]?.split('+')[0] || 'bin';
    const name = filename || (blob instanceof File ? blob.name : '') || `download.${ext}`;
    const blobUrl = URL.createObjectURL(blob);

    try {
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = name;
      a.style.display = 'none';
      a.rel = 'noopener noreferrer';
      document.body.appendChild(a);
      a.click();
      if (document.body.contains(a)) {
        document.body.removeChild(a);
      }
    } finally {
      const revokeDelayMs = Math.max(
        2000,
        Math.min(120_000, Math.ceil((blob.size || 0) / 1_000_000) * 1000)
      );
      setTimeout(() => URL.revokeObjectURL(blobUrl), revokeDelayMs);
    }
  }

  /**
   * @param {string | Blob} source
   * @param {string} [filename]
   */
  async download(source, filename = '') {
    const blob = await this.resolveBlob(source);
    const ext = blob.type.split('/')[1]?.split('+')[0] || 'bin';
    const name = filename || (blob instanceof File ? blob.name : '') || `download.${ext}`;

    if (
      isWebViewOrIOS() &&
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function' &&
      typeof File === 'function'
    ) {
      const file = new File([blob], name, { type: blob.type || 'application/octet-stream' });
      const canShare =
        typeof navigator.canShare !== 'function' || navigator.canShare({ files: [file] });
      if (canShare) {
        try {
          await navigator.share({ files: [file], title: name });
          return;
        } catch (err) {
          if (err instanceof DOMException && err.name === 'AbortError') {
            return;
          }
        }
      }
    }

    await this.downloadAnchor(blob, name);
  }
}

export const downloadService = new DownloadService();
