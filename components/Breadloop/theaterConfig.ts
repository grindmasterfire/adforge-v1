/**
 * Breadloop theater timing — single source for AdTheater and AdVideoPlayer.
 * Five sponsor slots of one minute each; the liveness check opens slot 3.
 * Server windows in breadloopRecord.ts / breadloopClose.ts are sized from these.
 */
export const SEGMENT_SECONDS = 60;
export const SEGMENT_COUNT = 5;
export const THEATER_DURATION = SEGMENT_SECONDS * SEGMENT_COUNT; // 300s show
export const LIVENESS_SEGMENT_INDEX = 2; // slot 3 of 5
