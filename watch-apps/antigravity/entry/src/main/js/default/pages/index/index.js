import router from '@system.router';
import bridge from '../../common/wearengine_bridge.js';
import { MSG_TYPES } from '../../common/protocol.js';
import { buzz } from '../../common/haptic.js';

export default {
  data: {
    connected: true,
    clock: '09:41',
    session: {
      model: 'Gemini Neon',
      status: 'running',
      summary: 'Refactoring auth middleware'
    },
    statusLabel: 'RUNNING',
    approvalCount: 2,
    activeTaskCount: 2,
    timerId: null
  },

  onInit() {
    this.syncFromGlobal();
    this.updateClock();
    this.timerId = setInterval(() => {
      this.updateClock();
    }, 30000);

    bridge.subscribe(() => {
      this.syncFromGlobal();
    }, (isConn) => {
      this.connected = isConn;
    });

    bridge.send(MSG_TYPES.REQUEST_SYNC, {});
  },

  onShow() {
    this.syncFromGlobal();
  },

  onDestroy() {
    if (this.timerId) {
      clearInterval(this.timerId);
    }
  },

  syncFromGlobal() {
    var gd = this.$app.$def.globalData;
    this.connected = gd.connected;
    this.session = gd.session;
    this.statusLabel = (gd.session.status || 'idle').toUpperCase();
    this.approvalCount = gd.approvals.length;
    var active = 0;
    for (var i = 0; i < gd.tasks.length; i++) {
      if (gd.tasks[i].status !== 'done') {
        active++;
      }
    }
    this.activeTaskCount = active;
  },

  updateClock() {
    var now = new Date();
    var hh = now.getHours();
    var mm = now.getMinutes();
    this.clock = (hh < 10 ? '0' + hh : '' + hh) + ':' + (mm < 10 ? '0' + mm : '' + mm);
  },

  openApprovals() {
    if (this.$app.$def.globalData.hapticEnabled) {
      buzz('short');
    }
    router.replace({ uri: 'pages/approvals/approvals' });
  },

  openTasks() {
    if (this.$app.$def.globalData.hapticEnabled) {
      buzz('short');
    }
    router.replace({ uri: 'pages/tasks/tasks' });
  },

  openPrompts() {
    if (this.$app.$def.globalData.hapticEnabled) {
      buzz('short');
    }
    router.replace({ uri: 'pages/prompts/prompts' });
  },

  openSettings() {
    if (this.$app.$def.globalData.hapticEnabled) {
      buzz('short');
    }
    router.replace({ uri: 'pages/settings/settings' });
  }
};
