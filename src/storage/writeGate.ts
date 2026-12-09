/**
 * While "Delete all my data" runs, nothing may write to storage: stopping sleep sounds logs
 * calm minutes, and resetting settings re-saves defaults, either of which would otherwise
 * recreate the database or key just after they were removed.
 */
let paused = false;
export const pauseWrites = () => {
  paused = true;
};
export const resumeWrites = () => {
  paused = false;
};
export const writesAllowed = () => !paused;
