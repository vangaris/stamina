import type { ExportFile } from '../types.ts';

/** Hands a file to the browser as a download. The data never leaves the device. */
export function downloadFile({ fileName, content, mimeType }: ExportFile): void {
  const url = URL.createObjectURL(new Blob([content], { type: mimeType }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}
