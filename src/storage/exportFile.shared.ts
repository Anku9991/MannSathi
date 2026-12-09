/** Gathers the export contents from the stores (shared by native and web). */
import Constants from 'expo-constants';
import { buildExport } from '@/logic/exportData';
import { useCalm } from '@/store/calm';
import { useCheckins } from '@/store/checkins';
import { useSettings } from '@/store/settings';

export type ExportResult = 'shared' | 'unavailable' | 'error';

export function currentExport(now = Date.now()) {
  const s = useSettings.getState();
  return buildExport({
    checkins: useCheckins.getState().items,
    calm: useCalm.getState().items,
    settings: {
      name: s.name,
      language: s.language,
      theme: s.theme,
      reminder: s.reminder,
      healthSource: s.healthSource,
    },
    appVersion: Constants.expoConfig?.version ?? '',
    now,
  });
}
