"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.completeBreadloopSession = exports.closeBreadloopWindow = exports.recordLivenessPassed = exports.confirmBreadloopSeat = exports.startBreadloopSession = void 0;
const admin = require("firebase-admin");
// Initialize admin SDK if not already initialized
if (admin.apps.length === 0) {
    admin.initializeApp();
}
// Re-export modular components for the functions layer
var breadloopStart_1 = require("./breadloopStart");
Object.defineProperty(exports, "startBreadloopSession", { enumerable: true, get: function () { return breadloopStart_1.startBreadloopSession; } });
var breadloopConfirm_1 = require("./breadloopConfirm");
Object.defineProperty(exports, "confirmBreadloopSeat", { enumerable: true, get: function () { return breadloopConfirm_1.confirmBreadloopSeat; } });
var breadloopRecord_1 = require("./breadloopRecord");
Object.defineProperty(exports, "recordLivenessPassed", { enumerable: true, get: function () { return breadloopRecord_1.recordLivenessPassed; } });
var breadloopClose_1 = require("./breadloopClose");
Object.defineProperty(exports, "closeBreadloopWindow", { enumerable: true, get: function () { return breadloopClose_1.closeBreadloopWindow; } });
Object.defineProperty(exports, "completeBreadloopSession", { enumerable: true, get: function () { return breadloopClose_1.completeBreadloopSession; } });
//# sourceMappingURL=breadloop.js.map