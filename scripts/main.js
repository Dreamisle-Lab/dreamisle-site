// 全站共享脚本：页脚年份、地址一键复制（像素 toast）、移动端汉堡菜单
// 经典脚本（非 module）：file:// 直开 dist 亦可运行

document.querySelectorAll('[data-year]').forEach((el) => {
  el.textContent = String(new Date().getFullYear())
})

/* ---------- 像素 toast 反馈 ---------- */
let toastEl = null
let toastTimer = 0

function showToast(message) {
  if (!toastEl) {
    toastEl = document.createElement('div')
    toastEl.className = 'pixel-toast'
    toastEl.setAttribute('role', 'status')
    document.body.appendChild(toastEl)
  }
  toastEl.textContent = message
  // 重启动画：先移除 class 强制回流再加回
  toastEl.classList.remove('is-show')
  void toastEl.offsetWidth
  toastEl.classList.add('is-show')
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => toastEl.classList.remove('is-show'), 2000)
}

/* ---------- 复制：clipboard API → execCommand 兜底 → 选中文本提示手动复制 ---------- */
function legacyCopy(text, done) {
  try {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.setAttribute('readonly', '')
    ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0'
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(ta)
    if (ok) {
      done()
      return
    }
  } catch {
    /* 继续走手动提示 */
  }

  // 最终兜底：选中页面上的地址文本，提示用户手动复制
  try {
    const target = document.querySelector('.copyable')
    if (target) {
      const range = document.createRange()
      range.selectNodeContents(target)
      const sel = window.getSelection()
      sel.removeAllRanges()
      sel.addRange(range)
    }
  } catch {
    /* ignore */
  }
  showToast(`当前环境不支持自动复制，请按 Ctrl/Cmd+C（${text}）`)
}

function copyText(text) {
  const done = () => showToast(`已复制：${text}`)
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(text).then(done).catch(() => legacyCopy(text, done))
    return
  }
  legacyCopy(text, done)
}

// [data-copy] 按钮（如首页「复制服务器地址」）
document.querySelectorAll('[data-copy]').forEach((btn) => {
  btn.addEventListener('click', () => copyText(btn.dataset.copy))
})

// .copyable 地址文本：点击或回车/空格复制（键盘可达）
document.querySelectorAll('.copyable').forEach((el) => {
  el.setAttribute('tabindex', '0')
  el.setAttribute('role', 'button')
  const text = el.textContent.trim()
  el.setAttribute('aria-label', `复制服务器地址 ${text}`)
  const run = () => copyText(text)
  el.addEventListener('click', run)
  el.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      run()
    }
  })
})

/* ---------- 移动端汉堡菜单 ---------- */
const navToggle = document.querySelector('.nav-toggle')
const headerInner = document.querySelector('.header-inner')

if (navToggle && headerInner) {
  const setNavOpen = (open) => {
    headerInner.dataset.navOpen = String(open)
    navToggle.setAttribute('aria-expanded', String(open))
    navToggle.setAttribute('aria-label', open ? '关闭菜单' : '打开菜单')
  }

  navToggle.addEventListener('click', () => {
    setNavOpen(headerInner.dataset.navOpen !== 'true')
  })

  // 点中任意导航项后自动收起（移动端体验）
  headerInner.querySelectorAll('.site-nav a').forEach((link) => {
    link.addEventListener('click', () => setNavOpen(false))
  })

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && headerInner.dataset.navOpen === 'true') {
      setNavOpen(false)
      navToggle.focus()
    }
  })
}