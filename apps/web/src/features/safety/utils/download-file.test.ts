import { afterEach, describe, expect, it, vi } from 'vitest';
import { EXPORT_CSV_FILE } from '../config.ts';
import { downloadFile } from './download-file.ts';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('downloadFile', () => {
  it('clicks a link to the content, named and typed as asked, then releases the object URL', async () => {
    const link = { href: '', download: '', click: vi.fn() };
    vi.stubGlobal('document', { createElement: () => link });
    let blob: Blob | undefined;
    vi.spyOn(URL, 'createObjectURL').mockImplementation((value) => {
      blob = value as Blob;
      return 'blob:stamina';
    });
    const revoke = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);

    downloadFile({ ...EXPORT_CSV_FILE, content: 'kind,logged_at' });

    expect(link).toMatchObject({ href: 'blob:stamina', download: EXPORT_CSV_FILE.fileName });
    expect(link.click).toHaveBeenCalledOnce();
    expect(revoke).toHaveBeenCalledWith('blob:stamina');
    expect(blob?.type).toBe(EXPORT_CSV_FILE.mimeType);
    expect(await blob!.text()).toBe('kind,logged_at');
  });
});
