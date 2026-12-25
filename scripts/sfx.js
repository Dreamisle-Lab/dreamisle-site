// 梦想屿音频模块（第七轮）：8-bit 音效默认开 + 程序化合成背景音乐（零素材文件）。
//
// 浏览器自动播放策略是硬约束：AudioContext 必须在首次用户手势回调内同步创建/恢复，
// 因此首次访问在解锁前不会有任何声音与控制台告警；解锁后音效与 BGM 即刻生效。
// 偏好经 localStorage 持久化（跨页保持）；主题切换不影响音频状态。
(() => {
  const STORAGE = { sfx: 'dreamisle-sfx', bgm: 'dreamisle-bgm', volume: 'dreamisle-volume' }

  function readPref(key, fallback) {
    try {
      const v = localStorage.getItem(key)
      return v === null ? fallback : v
    } catch {
      return fallback
    }
  }
  function writePref(key, value) {
    try {
      localStorage.setItem(key, value)
    } catch {
      /* 隐私模式等场景忽略 */
    }
  }

  let sfxEnabled = readPref(STORAGE.sfx, 'on') === 'on'
  let bgmEnabled = readPref(STORAGE.bgm, 'on') === 'on'
  let volume = Math.min(100, Math.max(0, Number(readPref(STORAGE.volume, '40')) || 40))

  // ---- 音频图（首次手势时惰性创建） ----
  let ctx = null
  let unlocked = false
  let masterGain = null // 总音量：所有声音经此输出
  let sfxBus = null
  let bgmBus = null // 兼作 BGM 淡入淡出节点
  let bgmIn = null // BGM 输入端 → 低通/延迟链
  let padNodes = []
  let arpTimer = 0
  let lfo = null

  let idleFaded = false // 是否因 30s 无交互已自动淡出
  let lastInteractionAt = Date.now()

  const BGM_BASE_GAIN = 0.13 // ≈ -18dB 感知量级，绝不盖过交互反馈
  const TOGGLE_TAU = 0.35 // 开关切换 ~1s 淡变
  const FADEIN_TAU = 0.8 // 首次解锁 ~2.5-3s 淡入

  const UNLOCK_HINT = '浏览器要求先与页面交互一次才能出声'

  /* ---------- 音量 ---------- */
  function applyMaster(instant) {
    if (!ctx || !masterGain) return
    const g = Math.pow(volume / 100, 2) * 0.9 // 感知曲线
    masterGain.gain.setTargetAtTime(g, ctx.currentTime, instant ? 0.01 : 0.06)
  }

  /* ---------- BGM 增益目标（开关 / 后台降音 / 闲置淡出三态合成） ---------- */
  function bgmTargetGain() {
    if (!bgmEnabled) return 0
    if (document.hidden) return BGM_BASE_GAIN * 0.12 // 页面不可见：大幅降音省资源
    if (idleFaded) return 0 // 无交互 30s：淡出
    return BGM_BASE_GAIN
  }

  function applyBgmGain(tau) {
    if (!ctx || !bgmBus) return
    bgmBus.gain.setTargetAtTime(bgmTargetGain(), ctx.currentTime, tau ?? TOGGLE_TAU)
  }

  /* ---------- 程序化 BGM：柔和垫音 + 稀疏琶音，低通去芯片味，反馈延迟做混响感延音 ---------- */
  const ARP_NOTES = [440.0, 523.25, 659.25, 783.99, 987.77] // A4 C5 E5 G5 B5（Am add9 色彩）

  function buildBgmGraph() {
    // 链：bgmIn → 低通 → （干声 + 反馈延迟湿声）→ bgmBus
    const lowpass = ctx.createBiquadFilter()
    lowpass.type = 'lowpass'
    lowpass.frequency.value = 1100
    lowpass.Q.value = 0.4

    const delay = ctx.createDelay(2)
    delay.delayTime.value = 0.42
    const feedback = ctx.createGain()
    feedback.gain.value = 0.38 // 反馈回路：尾音层层衰减，模拟空间感
    const wet = ctx.createGain()
    wet.gain.value = 0.35

    bgmIn = ctx.createGain()
    bgmIn.connect(lowpass)
    lowpass.connect(bgmBus) // 干声
    lowpass.connect(delay)
    delay.connect(feedback)
    feedback.connect(delay)
    delay.connect(wet)
    wet.connect(bgmBus) // 湿声

    // 垫音：A2 / E3 / C4 三角波轻叠 + 慢速 LFO 呼吸 swell
    const padChord = [110.0, 164.81, 261.63]
    lfo = ctx.createOscillator()
    lfo.type = 'sine'
    lfo.frequency.value = 0.05 // ~20s 一个呼吸周期
    const lfoDepth = ctx.createGain()
    lfoDepth.gain.value = 0.35
    lfo.connect(lfoDepth)
    lfo.start()

    for (const freq of padChord) {
      const osc = ctx.createOscillator()
      osc.type = 'triangle'
      osc.frequency.value = freq
      const g = ctx.createGain()
      g.gain.value = 0.05
      lfoDepth.connect(g.gain) // LFO 调制垫音音量，产生缓慢起伏
      osc.connect(g)
      g.connect(bgmIn)
      osc.start()
      padNodes.push(osc)
    }
  }

  function playArpNote() {
    const t = ctx.currentTime
    const osc = ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.value = ARP_NOTES[Math.floor(Math.random() * ARP_NOTES.length)]
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.16, t + 0.05) // 柔和起音
    g.gain.exponentialRampToValueAtTime(0.0001, t + 2.6) // 长尾衰减（配合延迟网络更有混响感）
    osc.connect(g)
    g.connect(bgmIn)
    osc.start(t)
    osc.stop(t + 2.8)
  }

  function scheduleArp() {
    clearTimeout(arpTimer)
    arpTimer = setTimeout(() => {
      if (ctx && bgmEnabled && !document.hidden) playArpNote()
      scheduleArp() // 无论当前是否发声都保持节奏调度
    }, 2200 + Math.random() * 3200) // 稀疏：2.2~5.4s 一颗
  }

  function startBgm() {
    if (!ctx) return
    buildBgmGraph()
    bgmBus.gain.cancelScheduledValues(ctx.currentTime)
    bgmBus.gain.setValueAtTime(0.0001, ctx.currentTime)
    applyBgmGain(FADEIN_TAU) // 解锁后 ~2.5-3s 淡入
    scheduleArp()
  }

  /* ---------- 8-bit 交互音效（悬停轻响 / 点击双音下滑） ---------- */
  let lastHoverAt = 0

  function blip(freq, dur = 0.05, gain = 0.03, delaySec = 0) {
    if (!unlocked || !sfxEnabled || !ctx) return
    const t = ctx.currentTime + delaySec
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    osc.type = 'square'
    osc.frequency.value = freq
    g.gain.setValueAtTime(gain, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    osc.connect(g)
    g.connect(sfxBus)
    osc.start(t)
    osc.stop(t + dur + 0.02)
  }

  const interactiveSelector = '.btn, .site-nav a'

  document.addEventListener('pointerover', (event) => {
    if (!unlocked) return
    const target = event.target instanceof Element ? event.target.closest(interactiveSelector) : null
    if (!target) return
    const now = performance.now()
    if (now - lastHoverAt < 150) return
    lastHoverAt = now
    blip(520, 0.03, 0.018)
  })

  document.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target.closest(interactiveSelector) : null
    if (!target) return
    blip(880, 0.04, 0.03)
    blip(440, 0.06, 0.03, 0.05)
  })

  /* ---------- 首次手势解锁：必须在手势回调内同步创建 AudioContext（iOS 要求） ---------- */
  function onFirstGesture() {
    window.removeEventListener('pointerdown', onFirstGesture, true)
    window.removeEventListener('keydown', onFirstGesture, true)
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return
    try {
      ctx = new AC()
    } catch {
      return
    }
    masterGain = ctx.createGain()
    masterGain.connect(ctx.destination)
    sfxBus = ctx.createGain()
    sfxBus.gain.value = 1
    sfxBus.connect(masterGain)
    bgmBus = ctx.createGain()
    bgmBus.gain.value = 0.0001
    bgmBus.connect(masterGain)

    unlocked = true
    applyMaster(true)
    if (ctx.state === 'suspended') ctx.resume().catch(() => {})
    if (bgmEnabled) startBgm()
    markInteraction() // 解锁手势本身也算一次交互
  }

  window.addEventListener('pointerdown', onFirstGesture, true)
  window.addEventListener('keydown', onFirstGesture, true)

  /* ---------- 闲置检测：无交互 30s 自动淡出 BGM，回到页面即恢复 ---------- */
  function markInteraction() {
    lastInteractionAt = Date.now()
    if (idleFaded && bgmEnabled && !document.hidden) {
      idleFaded = false
      applyBgmGain(TOGGLE_TAU) // 重新淡入
    }
  }
  for (const evt of ['pointerdown', 'keydown', 'wheel', 'touchstart']) {
    window.addEventListener(evt, markInteraction, { passive: true })
  }
  setInterval(() => {
    if (!unlocked || !bgmEnabled || document.hidden) return
    if (!idleFaded && Date.now() - lastInteractionAt > 30_000) {
      idleFaded = true
      applyBgmGain(TOGGLE_TAU)
    }
  }, 5000)

  /* ---------- 页面可见性：不可见降音、回页恢复（琶音调度同步避让后台） ---------- */
  document.addEventListener('visibilitychange', () => {
    if (!unlocked) return
    applyBgmGain(TOGGLE_TAU)
  })

  /* ---------- 顶栏控制芯片 + 主音量滑杆（JS 注入，六页共用） ---------- */
  function buildControls() {
    const nav = document.querySelector('.site-nav')
    const themeBtn = document.getElementById('theme-toggle')
    if (!nav || !themeBtn) return

    const group = document.createElement('div')
    group.className = 'audio-controls'
    group.setAttribute('role', 'group')
    group.setAttribute('aria-label', '音频控制')

    const mkChip = (id, label) => {
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.id = id
      btn.className = 'audio-chip'
      btn.textContent = label
      return btn
    }

    const sfxBtn = mkChip('sfx-toggle', '♪ 音效')
    const bgmBtn = mkChip('bgm-toggle', '♫ BGM')
    const slider = document.createElement('input')
    slider.type = 'range'
    slider.id = 'volume-slider'
    slider.min = '0'
    slider.max = '100'
    slider.step = '5'
    slider.value = String(volume)
    slider.setAttribute('aria-label', '主音量')

    const syncChips = () => {
      sfxBtn.classList.toggle('is-on', sfxEnabled)
      sfxBtn.setAttribute('aria-pressed', String(sfxEnabled))
      bgmBtn.classList.toggle('is-on', bgmEnabled)
      bgmBtn.setAttribute('aria-pressed', String(bgmEnabled))
    }
    syncChips()

    sfxBtn.title = UNLOCK_HINT
    bgmBtn.title = '背景音乐为 WebAudio 程序化合成（零素材）；' + UNLOCK_HINT
    slider.title = '主音量（音效与背景音乐共享）'

    sfxBtn.addEventListener('click', () => {
      sfxEnabled = !sfxEnabled
      writePref(STORAGE.sfx, sfxEnabled ? 'on' : 'off')
      syncChips()
      if (sfxEnabled) blip(660, 0.07) // 开启提示音（若已解锁）
    })

    bgmBtn.addEventListener('click', () => {
      bgmEnabled = !bgmEnabled
      writePref(STORAGE.bgm, bgmEnabled ? 'on' : 'off')
      syncChips()
      if (!unlocked) return // 未解锁：只更新偏好，首次手势后生效
      idleFaded = false
      lastInteractionAt = Date.now()
      if (bgmEnabled && !padNodes.length) startBgm()
      applyBgmGain(TOGGLE_TAU) // ~1s 淡入/淡出
    })

    slider.addEventListener('input', () => {
      volume = Number(slider.value) || 0
      writePref(STORAGE.volume, String(volume))
      applyMaster(false)
    })

    group.append(sfxBtn, bgmBtn, slider)
    themeBtn.before(group)
  }

  buildControls()

  // 测试钩子（只读为主）：验证脚本可检查解锁状态而不触发音频
  window.__dreamAudio = {
    get unlocked() {
      return unlocked
    },
    get ctxCreated() {
      return !!ctx
    },
    get sfxEnabled() {
      return sfxEnabled
    },
    get bgmEnabled() {
      return bgmEnabled
    },
    get volume() {
      return volume
    },
    get idleFaded() {
      return idleFaded
    },
    getBgmBusGain() {
      return bgmBus ? bgmBus.gain.value : null
    },
  }
})()