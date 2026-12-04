const readonly = names => Object.fromEntries(
  names.trim().split(/\s+/).filter(Boolean).map(name => [name, 'readonly'])
);

const browserGlobals = readonly(`
  window document navigator location history screen
  innerWidth innerHeight outerWidth outerHeight devicePixelRatio
  performance fetch XMLHttpRequest WebSocket Event EventTarget CustomEvent
  HTMLElement Element Node NodeList MutationObserver ResizeObserver
  CanvasRenderingContext2D OffscreenCanvas Image ImageData ImageBitmap
  WebGLRenderingContext WebGL2RenderingContext
  requestAnimationFrame cancelAnimationFrame requestIdleCallback cancelIdleCallback
  setTimeout clearTimeout setInterval clearInterval queueMicrotask
  addEventListener removeEventListener dispatchEvent
  getComputedStyle matchMedia
  localStorage sessionStorage indexedDB
  isSecureContext DeviceOrientationEvent DeviceMotionEvent
  Worker SharedWorker MessageChannel MessagePort
  URL URLSearchParams Blob File FileReader FormData Headers Request Response
  AbortController DOMException TextDecoder TextEncoder
  crypto atob btoa alert confirm prompt
`);

const workerGlobals = readonly(`
  self importScripts onmessage postMessage close
`);

export default [
  {
    files: ['content/js/**/*.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: {
        ...browserGlobals,
        ...workerGlobals,
        Astronomy: 'readonly'
      }
    },
    rules: {
      'no-undef': 'error'
    }
  },
  {
    files: ['tests/**/*.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: readonly('process Buffer')
    },
    rules: {
      'no-undef': 'error'
    }
  }
];
