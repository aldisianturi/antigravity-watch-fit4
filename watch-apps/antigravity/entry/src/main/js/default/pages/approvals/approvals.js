import router from '@system.router';
import bridge from '../../common/wearengine_bridge.js';
import { MSG_TYPES } from '../../common/protocol.js';
import { buzz } from '../../common/haptic.js';

export default {
  data: {
    approvals: [],
    current: {
      id: '',
      tool: '',
      command: '',
      timestamp: ''
    }
  },

  onInit() {
    this.refresh();
  },

  refresh() {
    var list = this.$app.$def.globalData.approvals;
    this.approvals = list;
    if (list.length > 0) {
      this.current = list[0];
    }
  },

  decide(decision) {
    if (this.approvals.length === 0) {
      return;
    }
    var item = this.approvals[0];
    if (this.$app.$def.globalData.hapticEnabled) {
      buzz(decision === 'approve' ? 'short' : 'long');
    }

    bridge.send(MSG_TYPES.APPROVAL_DECISION, {
      id: item.id,
      decision: decision
    });

    this.$app.$def.globalData.approvals.shift();
    this.refresh();
  },

  handleSwipe(e) {
    if (e.direction === 'right') {
      this.goBack();
    }
  },

  goBack() {
    router.replace({ uri: 'pages/index/index' });
  }
};
