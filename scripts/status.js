// 服务器实时状态条：mcsrvstat.us v3（CORS 开放）拉取 dreamisle.top:25590 状态，每 60 秒轮询。
// 降级策略：网络失败 / 接口异常时保持「状态获取中…」，不破坏布局；接口正常但离线时显示世界观文案。
// 演示参数（仅供视觉验收）：?status=online / ?status=offline 注入两态模拟数据；?server=地址 可临时换目标服。
(() => {
  const card = document.getElementById('server-status')
  if (!card) return

  const stateEl = card.querySelector('[data-status-state]')
  const playersEl = card.querySelector('[data-status-players]')
  const versionEl = card.querySelector('[data-status-version]')
  const hintEl = card.querySelector('[data-status-hint]')

  const params = new URLSearchParams(location.search)
  const SERVER = params.get('server') || 'dreamisle.top:25590'
  const API_URL = `https://api.mcsrvstat.us/3/${SERVER}`
  const demoState = params.get('status')

  function setState(mode, data) {
    card.dataset.state = mode
    if (mode === 'loading') {
      stateEl.textContent = '状态获取中…'
      playersEl.textContent = '——'
      versionEl.textContent = '——'
      hintEl.hidden = true
      return
    }
    if (mode === 'online') {
      stateEl.textContent = '在线 · 可拔锚启程'
      const players = data && data.players
      playersEl.textContent = players ? `${players.online} / ${players.max}` : '——'
      versionEl.textContent =
        data && typeof data.version === 'string' && data.version ? data.version : '——'
      hintEl.hidden = true
      return
    }
    // offline：接口正常但服务器不在线
    stateEl.textContent = '暂时沉入梦海'
    playersEl.textContent = '——'
    versionEl.textContent = '——'
    hintEl.textContent = '服务器正在小憩，稍后再来看看；也可扫码加群蹲后续动态。'
    hintEl.hidden = false
  }

  // 演示模式：直接注入两态数据，不发起网络请求
  if (demoState === 'online') {
    setState('online', { players: { online: 3, max: 20 }, version: '1.21.4' })
    return
  }
  if (demoState === 'offline') {
    setState('offline')
    return
  }

  async function refresh() {
    try {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 8000)
      const res = await fetch(API_URL, { signal: controller.signal })
      clearTimeout(timer)
      if (!res.ok) throw new Error('HTTP ' + res.status)
      const data = await res.json()
      setState(data && data.online === true ? 'online' : 'offline', data)
    } catch {
      // 拉取失败：维持「状态获取中…」，等下一轮轮询
    }
  }

  setState('loading')
  refresh()
  setInterval(refresh, 60_000)
})()