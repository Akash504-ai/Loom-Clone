export function getBrowserCapabilities() {
  return {
    secureContext: window.isSecureContext,

    screenRecording:
      typeof navigator.mediaDevices?.getDisplayMedia === 'function',

    mediaRecorder:
      typeof MediaRecorder !== 'undefined',

    microphone:
      typeof navigator.mediaDevices?.getUserMedia === 'function',

    indexedDB:
      typeof indexedDB !== 'undefined',

    webAssembly:
      typeof WebAssembly !== 'undefined',

    serviceWorker:
      'serviceWorker' in navigator,

    offlineCache:
      'caches' in window,
  }
}
