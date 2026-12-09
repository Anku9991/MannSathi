/**
 * Web export: on phones that support it, opens the system share sheet with the file (Web
 * Share API); otherwise downloads it. Nothing is uploaded by the app.
 */
import { exportFileName } from '@/logic/exportData';
import { currentExport, type ExportResult } from './exportFile.shared';

export type { ExportResult };
export { currentExport };

export async function exportAndShare(dialogTitle: string): Promise<ExportResult> {
  try {
    const now = Date.now();
    const name = exportFileName(now);
    const text = JSON.stringify(currentExport(now), null, 2);
    const file = typeof File !== 'undefined' ? new File([text], name, { type: 'application/json' }) : null;
    if (file && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: dialogTitle });
        return 'shared';
      } catch (e) {
        if ((e as Error)?.name === 'AbortError') return 'shared'; // the person closed the sheet
        // fall through to a download
      }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    return 'shared';
  } catch {
    return 'error';
  }
}
