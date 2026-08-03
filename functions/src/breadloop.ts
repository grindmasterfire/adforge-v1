import * as admin from 'firebase-admin';

// Initialize admin SDK if not already initialized
if (admin.apps.length === 0) {
  admin.initializeApp();
}

// Re-export modular components for the functions layer
export { startBreadloopSession } from './breadloopStart';
export { confirmBreadloopSeat } from './breadloopConfirm';
export { recordLivenessPassed } from './breadloopRecord';
export { closeBreadloopWindow, completeBreadloopSession } from './breadloopClose';
