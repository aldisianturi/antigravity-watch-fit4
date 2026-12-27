import router from '@system.router';
import bridge from '../../common/wearengine_bridge.js';
import { buzz } from '../../common/haptic.js';

export default {
  data: {
    statusText: 'Terhubung',
    hapticEnabled: true
  },

  onInit() {
    var gd = this.$app.$def.globalData;
    this.hapticEnabled = gd.hapticEnabled;
    this.statusText = gd.connected ? 'Terhubung (Wear Engine)' : 'Terputus';
  },

  testPing() {
    if (this.hapticEnabled) {
      buzz('short');
    }
    this.statusText = 'Mengirim ping...';
    bridge.ping((ok, detail) => {
      this.$app.$def.globalData.connected = ok;
      this.statusText = ok ? 'OK: ' + detail : 'Gagal: ' + detail;
    });
  },

  toggleHaptic() {
    this.hapticEnabled = !this.hapticEnabled;
    this.$app.$def.globalData.hapticEnabled = this.hapticEnabled;
    if (this.hapticEnabled) {
      buzz('short');
    }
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
