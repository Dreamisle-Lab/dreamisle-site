// 克制动效（第六轮）：区块进视口上浮淡入 + 背景漂浮像素方块与鼠标视差。
// 全部动效在 prefers-reduced-motion: reduce 下降级为静态；移动端关闭视差保性能。
(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  /* ---------- 区块进视口淡入（一次性，不循环） ---------- */
  const revealTargets = document.querySelectorAll('[data-reveal]')
  if (revealTargets.length && !reduceMotion) {
    // 隐藏态仅在 JS 激活时启用：脚本失败/老浏览器下内容保持可见
    document.documentElement.classList.add('js-motion')

    let io = null
    const show = (el) => {
      el.classList.add('is-in')
      if (io) io.unobserve(el) // 一次性动画
    }

    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) show(entry.target)
          }
        },
        { threshold: 0.08, rootMargin: '0px 0px -6% 0px' }
      )
      revealTargets.forEach((el) => io.observe(el))
    }

    // 兜底：快速滚动（跳滚 / End 键 / 锚点跳转）会让 IO 漏掉「被越过」的元素
    // （越过前后均不相交、无状态变化，不触发回调），用滚动扫描补齐，防止内容永久隐藏。
    // 直接同步扫描而非 rAF：rAF 在页面不可见/后台时会被浏览器节流甚至挂起，
    // scroll 事件本身是确定性的；待扫元素每页仅个位数，开销可忽略。
    const sweepReveals = () => {
      for (const el of document.querySelectorAll('[data-reveal]:not(.is-in)')) {
        const rect = el.getBoundingClientRect()
        if (rect.top < window.innerHeight * 0.94 || rect.bottom < 0) show(el)
      }
    }
    window.addEventListener('scroll', sweepReveals, { passive: true })

    // 初始位置可能已在页面中部（锚点/刷新保留滚动位置），先扫一次；无 IO 时直接全部呈现
    if (io) sweepReveals()
    else revealTargets.forEach(show)
  }

  /* ---------- 环境像素方块（极慢速漂浮） ---------- */
  if (reduceMotion) return

  const layer = document.createElement('div')
  layer.className = 'ambient-layer'
  layer.setAttribute('aria-hidden', 'true')
  document.body.appendChild(layer)

  const isMobile = window.matchMedia('(max-width: 767px), (pointer: coarse)').matches
  const COUNT = isMobile ? 4 : 8 // 移动端减半，保性能
  const VARIANTS = ['amb-grass', 'amb-rock', 'amb-gold']

  for (let i = 0; i < COUNT; i++) {
    const block = document.createElement('span')
    block.className = 'ambient-block ' + VARIANTS[i % VARIANTS.length]
    // 确定性散布：横向靠边、纵向避开上部 1/3（导航与 Hero 文字区背后保持安静），
    // 主要活动在中下部实体卡片背后的空隙
    block.style.left = 3 + ((i * 37) % 94) + '%'
    block.style.top = 34 + ((i * 53) % 56) + '%'
    block.style.animationDuration = 48 + ((i * 13) % 48) + 's' // 48~95s 极慢速
    block.style.animationDelay = -((i * 7) % 40) + 's' // 负延迟错开相位
    layer.appendChild(block)
  }

  /* ---------- 鼠标视差：整层平移 ≤8px，rAF 节流；移动端关闭 ---------- */
  if (!isMobile && window.matchMedia('(pointer: fine)').matches) {
    let rafId = 0
    document.addEventListener(
      'mousemove',
      (event) => {
        if (rafId) return
        rafId = requestAnimationFrame(() => {
          rafId = 0
          const dx = (event.clientX / window.innerWidth - 0.5) * 16 // ±8px
          const dy = (event.clientY / window.innerHeight - 0.5) * 16
          layer.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`
        })
      },
      { passive: true }
    )
  }
})()