import { healthConnectAdapter } from './healthConnectAdapter';
import { healthKitAdapter } from './healthKitAdapter';
import { mockProvider } from './mockProvider';
import type { HealthDataProvider, HealthSourceId } from './types';

export * from './types';

export const providers: Record<HealthSourceId, HealthDataProvider> = {
  demo: mockProvider,
  healthConnect: healthConnectAdapter,
  healthKit: healthKitAdapter,
};

/** The real platform source for this device, if any. */
export const platformSource = (os: string): HealthSourceId | null =>
  os === 'android' ? 'healthConnect' : os === 'ios' ? 'healthKit' : null;
