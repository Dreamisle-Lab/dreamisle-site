// 「加入我们」申请表单：前端完整校验 + 提交状态提示
// 注意：前端校验只为体验，服务端（POST /api/apply）会做二次校验，勿只信一端。

const form = document.getElementById('apply-form')
if (form) {
  const statusEl = form.querySelector('[data-form-status]')
  const submitBtn = form.querySelector('[data-submit-btn]')
  const successPanel = document.querySelector('[data-form-success]')
  const resetBtn = document.querySelector('[data-reset-form]')

  // 与服务端保持一致的校验规则
  const QQ_RE = /^[1-9]\d{4,11}$/
  const PHONE_RE = /^1[3-9]\d{9}$/
  const PLAY_TIME_OPTIONS = [
    '工作日晚上',
    '工作日下午',
    '周末全天',
    '寒暑假全天',
    '时间不固定'
  ]

  const validators = {
    nickname(value) {
      if (!value) return '请填写玩家昵称'
      if (value.length > 24) return '昵称不能超过 24 个字符'
      return ''
    },
    qq(value) {
      if (!value) return '请填写 QQ 号'
      if (!QQ_RE.test(value)) return 'QQ 号格式不正确（5~12 位数字，首位不为 0）'
      return ''
    },
    phone(value) {
      if (!value) return '请填写手机号'
      if (!PHONE_RE.test(value)) return '手机号格式不正确（须为 11 位大陆手机号）'
      return ''
    },
    playTime(value) {
      if (value && !PLAY_TIME_OPTIONS.includes(value)) return '请选择列表中的时间段'
      return ''
    },
    reason(value) {
      if (value.length > 500) return '申请理由不能超过 500 字'
      return ''
    }
  }

  function fieldError(name, message) {
    const el = form.querySelector(`[data-error-for="${name}"]`)
    if (el) el.textContent = message || ''
    const input = form.elements[name]
    if (input) input.setAttribute('aria-invalid', message ? 'true' : 'false')
  }

  function validateAll() {
    const values = {}
    let firstInvalid = null
    for (const [name, validate] of Object.entries(validators)) {
      const input = form.elements[name]
      const value = input ? input.value.trim() : ''
      values[name] = value
      const message = validate(value)
      fieldError(name, message)
      if (message && !firstInvalid) firstInvalid = input
    }
    return { values, firstInvalid }
  }

  function setStatus(message, kind) {
    statusEl.textContent = message || ''
    statusEl.classList.toggle('is-error', kind === 'error')
    statusEl.classList.toggle('is-ok', kind === 'ok')
  }

  // 输入即时清除该字段错误提示
  form.addEventListener('input', (event) => {
    const name = event.target.name
    if (name && validators[name]) fieldError(name, '')
  })

  // 理由字数统计
  const reasonInput = form.elements.reason
  const counter = document.querySelector('[data-count-for="reason"]')
  if (reasonInput && counter) {
    reasonInput.addEventListener('input', () => {
      counter.textContent = String(reasonInput.value.length)
    })
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault()
    setStatus('', null)

    const { values, firstInvalid } = validateAll()
    if (firstInvalid) {
      setStatus('提交失败：请先修正表单中标出的问题。', 'error')
      firstInvalid.focus()
      return
    }

    submitBtn.disabled = true
    submitBtn.textContent = '提交中…'

    try {
      // 相对路径：与后端同域部署时任意子路径下均可达；file:// 直开时失败属预期（页面已提示需启动后端）
      const res = await fetch('./api/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values)
      })

      let data = null
      try {
        data = await res.json()
      } catch {
        // 响应不是 JSON（如反代返回 HTML 错误页）
      }

      if (res.ok && data && data.ok) {
        form.hidden = true
        if (successPanel) {
          successPanel.hidden = false
          successPanel.focus()
        }
        return
      }

      // 服务端校验失败：把字段级错误回显到对应输入框
      if (data && data.fields) {
        for (const [name, message] of Object.entries(data.fields)) {
          fieldError(name, message)
        }
      }
      setStatus(
        (data && data.error) || `提交失败（HTTP ${res.status}），请稍后重试。`,
        'error'
      )
    } catch {
      setStatus('网络异常，提交未成功。请检查网络后重试。', 'error')
    } finally {
      submitBtn.disabled = false
      submitBtn.textContent = '提交申请'
    }
  })

  // 「再填一份」：重置并回到表单
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      form.reset()
      form.hidden = false
      if (successPanel) successPanel.hidden = true
      Object.keys(validators).forEach((name) => fieldError(name, ''))
      if (counter) counter.textContent = '0'
      setStatus('', null)
      form.elements.nickname.focus()
    })
  }
}