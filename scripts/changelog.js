// 服务器动态渲染器：读取 public/changelog.json，数据驱动生成 MC 面板卡片流。
// - changelog.html 的 #changelog-list → 全量列表（按日期倒序）
// - index.html 的 #latest-changelog   → 最近 3 条摘要 + 「查看全部」跳转
// file:// 直开时 fetch 会被浏览器拦截：优雅显示提示（与表单同理，需静态服务/后端环境）。
(() => {
  const fullList = document.getElementById('changelog-list')
  const latestList = document.getElementById('latest-changelog')
  if (!fullList && !latestList) return

  // type → 顶缘条配色 class（见 main.css .changelog-card.type-*）
  const TYPE_CLASS = { 新增: 'type-new', 优化: 'type-optimize', 修复: 'type-fix' }

  function buildCard(entry, compact) {
    const card = document.createElement('article')
    card.className = 'changelog-card mc-panel ' + (TYPE_CLASS[entry.type] || 'type-other')

    const meta = document.createElement('p')
    meta.className = 'changelog-meta'
    const typeChip = document.createElement('span')
    typeChip.className = 'chip chip-' + (TYPE_CLASS[entry.type] || 'type-other')
    typeChip.textContent = entry.type || '动态'
    const dateChip = document.createElement('span')
    dateChip.className = 'chip chip-plain'
    dateChip.textContent = entry.date || ''
    const versionChip = document.createElement('span')
    versionChip.className = 'chip chip-version'
    versionChip.textContent = entry.version || ''
    meta.append(typeChip, dateChip, versionChip)

    const title = document.createElement('h3')
    title.textContent = entry.title || ''

    card.append(meta, title)

    if (!compact && Array.isArray(entry.items) && entry.items.length > 0) {
      const ul = document.createElement('ul')
      for (const text of entry.items) {
        const li = document.createElement('li')
        li.textContent = text
        ul.appendChild(li)
      }
      card.appendChild(ul)
    }
    return card
  }

  function showFallback() {
    const hint = document.createElement('p')
    hint.className = 'changelog-fallback'
    hint.textContent =
      '暂时无法加载更新日志：直接双击打开页面时浏览器会拦截本地 JSON 读取，请通过 npm run dev 或静态托管访问本页。'
    if (fullList) fullList.appendChild(hint)
    if (latestList) latestList.appendChild(hint)
  }

  fetch('./changelog.json')
    .then((res) => {
      if (!res.ok) throw new Error('HTTP ' + res.status)
      return res.json()
    })
    .then((data) => {
      const entries = [...(data.entries || [])].sort((a, b) =>
        String(b.date || '').localeCompare(String(a.date || ''))
      )
      if (fullList) {
        fullList.textContent = ''
        for (const entry of entries) fullList.appendChild(buildCard(entry, false))
      }
      if (latestList) {
        latestList.textContent = ''
        for (const entry of entries.slice(0, 3)) latestList.appendChild(buildCard(entry, true))
      }
    })
    .catch(showFallback)
})()