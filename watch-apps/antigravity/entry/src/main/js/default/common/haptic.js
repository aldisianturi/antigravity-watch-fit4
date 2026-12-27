import vibrator from '@system.vibrator';

export function buzz(mode) {
  try {
    vibrator.vibrate({
      mode: mode || 'short',
      success: function () {},
      fail: function (data, code) {
        console.info('[Haptic] vibrate unavailable: ' + code);
      }
    });
  } catch (e) {
    console.info('[Haptic] Previewer skip vibrate');
  }
}
