// 主题切换：亮/暗双主题。初始值由各页 <head> 内联脚本先行写入（防闪白），
// 这里负责按钮交互、localStorage 持久化与跟随系统偏好（用户未手动选择时）。
(() => {
  const root = document.documentElement
  const btn = document.getElementById('theme-toggle')
  if (!btn) return

  const mq = window.matchMedia('(prefers-color-scheme: light)')

  function currentTheme() {
    return root.getAttribute('data-theme') === 'light' ? 'light' : 'dark'
  }

  function apply(theme, persist) {
    root.setAttribute('data-theme', theme)
    if (persist) {
      try {
        localStorage.setItem('dreamisle-theme', theme)
      } catch {
        /* 隐私模式等场景下忽略持久化失败 */
      }
    }
    btn.setAttribute(
      'aria-label',
      theme === 'light' ? '当前为亮色（羊皮纸白天），点击切换到暗色夜空' : '当前为暗色（梦海夜空），点击切换到亮色白天'
    )
  }

  // 页面加载：同步按钮语义（data-theme 已由内联脚本设置）
  apply(currentTheme(), false)

  btn.addEventListener('click', () => {
    // 300ms 交叉淡化（prefers-reduced-motion 下跳过，直接切换）
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!reduce) {
      root.classList.add('theme-crossfade')
      setTimeout(() => root.classList.remove('theme-crossfade'), 360)
    }
    apply(currentTheme() === 'light' ? 'dark' : 'light', true)
  })

  // 未手动选择过时，跟随系统亮暗偏好变化
  const onSystemChange = (event) => {
    let saved = null
    try {
      saved = localStorage.getItem('dreamisle-theme')
    } catch {
      /* ignore */
    }
    if (!saved) root.setAttribute('data-theme', event.matches ? 'light' : 'dark')
  }
  if (typeof mq.addEventListener === 'function') {
    mq.addEventListener('change', onSystemChange)
  }
})()