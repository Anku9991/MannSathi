/**
 * Companion-band data. Everything the app reads from a band goes through HealthDataProvider,
 * so the UI never knows (or cares) whether data comes from the demo generator, Android
 * Health Connect or Apple HealthKit. All reads are read-only and stay on the device.
 */

export type HealthSourceId = 'demo' | 'healthConnect' | 'healthKit';

export interface TimeRange {
  start: Date;
  end: Date;
}

export interface HeartRateSample {
  time: number; // epoch ms
  bpm: number;
}

/**
 * Heart-rate variability. Health Connect reports RMSSD, HealthKit reports SDNN. They are not
 * interchangeable, so each sample keeps its method and the stress estimate only compares
 * like with like.
 */
export interface HrvSample {
  time: number;
  ms: number;
  method: 'rmssd' | 'sdnn';
}

export interface SleepSession {
  start: number;
  end: number;
  /** Minutes actually asleep (awake stages removed), when the source reports stages */
  asleepMinutes: number;
}

export type PermissionResult = 'granted' | 'denied' | 'unavailable';

export interface HealthDataProvider {
  readonly id: HealthSourceId;
  /** True for generated sample data — the UI must label it "Demo data". */
  readonly isDemo: boolean;
  /** Is the platform service installed / supported on this device? */
  isAvailable(): Promise<boolean>;
  /** Ask for read-only access to heart rate, HRV and sleep. */
  requestPermissions(): Promise<PermissionResult>;
  getHeartRate(range: TimeRange): Promise<HeartRateSample[]>;
  getRestingHeartRate(range: TimeRange): Promise<HeartRateSample[]>;
  getHrv(range: TimeRange): Promise<HrvSample[]>;
  getSleep(range: TimeRange): Promise<SleepSession[]>;
}
