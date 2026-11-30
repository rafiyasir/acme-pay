import type { Clock } from '../application/ports/clock.js';

export class SystemClock implements Clock {
  // The UTC date, so the result does not depend on where the server runs.
  today() {
    return new Date().toISOString().slice(0, 10);
  }
}
