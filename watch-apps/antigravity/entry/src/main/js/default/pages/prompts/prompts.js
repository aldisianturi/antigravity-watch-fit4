import router from '@system.router';
import bridge from '../../common/wearengine_bridge.js';
import { MSG_TYPES } from '../../common/protocol.js';
import { buzz } from '../../common/haptic.js';

export default {
  data: {
    lastSent: '',
    presets: [
      { id: 'status', label: 'Ringkasan Progres', prompt: 'Berikan ringkasan status task saat ini.' },
      { id: 'tests', label: 'Jalankan Unit Test', prompt: 'Jalankan seluruh unit test dan laporkan hasilnya.' },
      { id: 'git', label: 'Cek Git Status', prompt: 'Periksa git status dan daftar file yang berubah.' },
      { id: 'continue', label: 'Lanjutkan Langkah', prompt: 'Lanjutkan ke langkah berikutnya.' },
      { id: 'pause', label: 'Jeda Semua Task', prompt: 'Hentikan sementara semua proses yang berjalan.' }
    ]
  },

  sendPreset(item) {
    if (this.$app.$def.globalData.hapticEnabled) {
      buzz('short');
    }
    bridge.send(MSG_TYPES.QUICK_PROMPT, {
      presetId: item.id,
      prompt: item.prompt
    });
    this.lastSent = item.label;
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
