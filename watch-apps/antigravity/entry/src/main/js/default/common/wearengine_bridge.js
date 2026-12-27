/**
 * Antigravity Watch Bridge backed by HuaSideload's bridge.js (Wear Engine P2P).
 *
 * Uses HuaSideload's JSON wire format `{"t": type, ...}` and defers `start()`
 * until after the first screen renders to avoid freezing Lite Wearable watches.
 */

import rawBridge from './bridge.js';
import { MSG_TYPES } from './protocol.js';

var isConnected = false;
var started = false;
var listeners = [];
var stateListeners = [];

function notifyState(connected) {
  isConnected = connected;
  for (var i = 0; i < stateListeners.length; i++) {
    try {
      stateListeners[i](connected);
    } catch (e) {}
  }
}

function notifyPayload(payload) {
  for (var i = 0; i < listeners.length; i++) {
    try {
      listeners[i](payload);
    } catch (e) {}
  }
}

export default {
  init(options) {
    if (options && options.onStateChange) {
      stateListeners.push(options.onStateChange);
    }
    if (options && options.onPayload) {
      listeners.push(options.onPayload);
    }
    rawBridge.listen(function (msg) {
      if (!msg) {
        return;
      }
      var normalized = msg;
      if (msg.t && !msg.type) {
        normalized.type = msg.t;
      }
      notifyState(true);
      notifyPayload(normalized);
    });
  },

  ensureStarted() {
    if (started) {
      return;
    }
    started = true;
    // Defer Wear Engine startup slightly so the first watch frame renders first
    setTimeout(function () {
      rawBridge.start(function (err) {
        notifyState(!err);
      });
    }, 300);
  },

  subscribe(onPayload, onStateChange) {
    if (onPayload) {
      listeners.push(onPayload);
    }
    if (onStateChange) {
      stateListeners.push(onStateChange);
    }
    this.ensureStarted();
  },

  ping(callback) {
    this.ensureStarted();
    rawBridge.send({ t: MSG_TYPES.PING, ts: Date.now() }, function (ok) {
      notifyState(ok);
      if (callback) {
        callback(ok, ok ? 'HuaSideload P2P OK' : 'Phone Offline');
      }
    });
  },

  send(type, data, callback) {
    this.ensureStarted();
    var msg = { t: type, ts: Date.now() };
    if (data) {
      var keys = Object.keys(data);
      for (var i = 0; i < keys.length; i++) {
        msg[keys[i]] = data[keys[i]];
      }
    }
    rawBridge.send(msg, function (ok) {
      if (callback) {
        callback(ok);
      }
    });
  },

  getConnectionStatus() {
    return isConnected;
  },

  destroy() {
    listeners = [];
    stateListeners = [];
  }
};
