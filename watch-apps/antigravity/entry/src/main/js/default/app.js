import bridge from './common/wearengine_bridge.js';

export default {
  globalData: {
    appName: 'Antigravity',
    connected: false,
    hapticEnabled: true,
    session: {
      id: 'sess-01',
      model: 'Gemini Neon',
      status: 'running',
      summary: 'Refactoring auth middleware'
    },
    approvals: [
      {
        id: 'apr-101',
        tool: 'run_command',
        command: 'npm test -- --watch=false',
        risk: 'low',
        timestamp: 'Baru saja'
      },
      {
        id: 'apr-102',
        tool: 'run_command',
        command: 'git push origin feat/watch-sync',
        risk: 'medium',
        timestamp: '1m lalu'
      }
    ],
    tasks: [
      {
        id: 'tsk-1',
        title: 'Build Watch Fit 4 UI',
        agent: 'Orchestrator',
        progress: 82,
        status: 'running'
      },
      {
        id: 'tsk-2',
        title: 'Audit Firestore Rules',
        agent: 'Subagent',
        progress: 100,
        status: 'done'
      },
      {
        id: 'tsk-3',
        title: 'Deploy Cloud Run Rev 4',
        agent: 'Gemini Helium',
        progress: 45,
        status: 'waiting'
      }
    ]
  },

  onCreate() {
    console.info('[AntigravityWatch] Application onCreate');
    bridge.init({
      peerPkgName: '__HUASIDELOAD_PHONE_PACKAGE__',
      onStateChange: (connected) => {
        this.globalData.connected = connected;
      },
      onPayload: (payload) => {
        this.handleIncomingPayload(payload);
      }
    });
  },

  onDestroy() {
    console.info('[AntigravityWatch] Application onDestroy');
    bridge.destroy();
  },

  handleIncomingPayload(payload) {
    if (!payload || !payload.type) {
      return;
    }
    if (payload.type === 'STATE_SYNC') {
      if (payload.session) {
        this.globalData.session = payload.session;
      }
      if (payload.approvals) {
        this.globalData.approvals = payload.approvals;
      }
      if (payload.tasks) {
        this.globalData.tasks = payload.tasks;
      }
    } else if (payload.type === 'APPROVAL_REQUEST' && payload.item) {
      this.globalData.approvals.unshift(payload.item);
    }
  }
};
