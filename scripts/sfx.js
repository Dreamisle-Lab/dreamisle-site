// 8-bit「咔哒」音效开关：默认关闭，纯装饰。
// 声音由 WebAudio 运行时合成（方波短音），不引入任何音频素材文件。
(() => {
  const btn = document.createElement('button')
  btn.type = 'button'
  btn.className = 'sfx-toggle'
  btn.setAttribute('aria-pressed', 'false')
  btn.textContent = '♪ 8-bit 音效：关'

  let enabled = false
  let audioCtx = null
  let lastHoverAt = 0

  // 合成一个短促方波音
  function blip(freq, dur = 0.05, gain = 0.03, delay = 0) {
    if (!audioCtx) return
    const t = audioCtx.currentTime + delay
    const osc = audioCtx.createOscillator()
    const g = audioCtx.createGain()
    osc.type = 'square'
    osc.frequency.value = freq
    g.gain.setValueAtTime(gain, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    osc.connect(g).connect(audioCtx.destination)
    osc.start(t)
    osc.stop(t + dur + 0.02)
  }

  btn.addEventListener('click', () => {
    enabled = !enabled
    // 首次开启时才创建 AudioContext（满足浏览器用户手势要求）
    if (enabled && !audioCtx) {
      try {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)()
      } catch {
        audioCtx = null
      }
    }
    btn.setAttribute('aria-pressed', String(enabled))
    btn.textContent = enabled ? '♪ 8-bit 音效：开' : '♪ 8-bit 音效：关'
    if (enabled) blip(660, 0.07) // 开启提示音
  })

  const interactiveSelector = '.btn, .site-nav a'

  // 悬停轻响：120ms 节流，避免连续扫过时噪音
  document.addEventListener('pointerover', (event) => {
    if (!enabled || !audioCtx) return
    const target = event.target instanceof Element ? event.target.closest(interactiveSelector) : null
    if (!target) return
    const now = performance.now()
    if (now - lastHoverAt < 120) return
    lastHoverAt = now
    blip(520, 0.03, 0.02)
  })

  // 点击「咔哒」：双音下滑
  document.addEventListener('click', (event) => {
    if (!enabled || !audioCtx) return
    const target = event.target instanceof Element ? event.target.closest(interactiveSelector) : null
    if (!target) return
    blip(880, 0.04, 0.03)
    blip(440, 0.06, 0.03, 0.05)
  })

  document.body.appendChild(btn)
})()