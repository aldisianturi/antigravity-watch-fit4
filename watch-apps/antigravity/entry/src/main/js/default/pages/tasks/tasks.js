import router from '@system.router';
import bridge from '../../common/wearengine_bridge.js';
import { MSG_TYPES } from '../../common/protocol.js';
import { buzz } from '../../common/haptic.js';

export default {
  data: {
    tasks: []
  },

  onInit() {
    this.tasks = this.$app.$def.globalData.tasks;
  },

  toggleTask(taskId) {
    if (this.$app.$def.globalData.hapticEnabled) {
      buzz('short');
    }
    var list = this.$app.$def.globalData.tasks;
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === taskId && list[i].status !== 'done') {
        var nextStatus = list[i].status === 'running' ? 'paused' : 'running';
        list[i].status = nextStatus;
        bridge.send(MSG_TYPES.TASK_ACTION, {
          id: taskId,
          action: nextStatus === 'paused' ? 'pause' : 'resume'
        });
        break;
      }
    }
    this.tasks = list.slice(0);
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
