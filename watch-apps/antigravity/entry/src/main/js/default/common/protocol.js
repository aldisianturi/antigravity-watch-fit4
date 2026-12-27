/**
 * Shared JSON P2P Protocol between Huawei Watch Fit 4 (Lite Wearable)
 * and the Antigravity Phone/Desktop Companion Bridge via Huawei Wear Engine.
 *
 * Keep payloads compact (< 1 KB) for reliable Bluetooth LE transfer.
 */

export const MSG_TYPES = {
  PING: 'PING',
  PONG: 'PONG',
  REQUEST_SYNC: 'REQUEST_SYNC',
  STATE_SYNC: 'STATE_SYNC',
  APPROVAL_REQUEST: 'APPROVAL_REQUEST',
  APPROVAL_DECISION: 'APPROVAL_DECISION',
  QUICK_PROMPT: 'QUICK_PROMPT',
  TASK_ACTION: 'TASK_ACTION'
};

export function createPacket(type, data) {
  var packet = {
    v: 1,
    type: type,
    ts: Date.now()
  };
  if (data) {
    var keys = Object.keys(data);
    for (var i = 0; i < keys.length; i++) {
      packet[keys[i]] = data[keys[i]];
    }
  }
  return JSON.stringify(packet);
}

export function parsePacket(raw) {
  try {
    if (typeof raw === 'string') {
      return JSON.parse(raw);
    }
    return raw;
  } catch (err) {
    console.error('[Protocol] Failed to parse packet: ' + err);
    return null;
  }
}
