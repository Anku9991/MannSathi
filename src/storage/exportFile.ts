/**
 * Writes the export to a temporary file, opens the system share sheet, then deletes the
 * temporary copy. The app never uploads anything; the person chooses where it goes.
 */
import { File } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { exportFileName } from '@/logic/exportData';
import { currentExport, type ExportResult } from './exportFile.shared';
import { appDirs, ensureDir } from './files';

export type { ExportResult };

export async function exportAndShare(dialogTitle: string): Promise<ExportResult> {
  if (!(await Sharing.isAvailableAsync().catch(() => false))) return 'unavailable';
  const now = Date.now();
  const file = new File(ensureDir(appDirs.exports()), exportFileName(now));
  try {
    file.create({ overwrite: true });
    await file.write(JSON.stringify(currentExport(now), null, 2));
    await Sharing.shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json', dialogTitle });
    return 'shared';
  } catch {
    return 'error';
  } finally {
    try {
      if (file.exists) file.delete();
    } catch {
      // the exports folder is also removed by "Delete all my data"
    }
  }
}
