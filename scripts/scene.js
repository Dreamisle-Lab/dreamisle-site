// Hero 区像素场景占位插画：Canvas 绘制「梦海悬浮方块岛 + 灯塔剪影」
// 纯代码生成（字符画 → 色块），无外部素材；file:// 直开亦可用（经典脚本）。
// 首屏性能：IntersectionObserver 延迟到进入视口才初始化绘制（不支持时立即绘制）。
(() => {
  const canvas = document.getElementById('hero-scene')
  if (!canvas) return

  // 字符 → 颜色映射（梦海蓝紫底 + MC 草绿/泥土棕）
  const COLORS = {
    G: '#7ec850', // 草尖亮绿
    g: '#5d9c3b', // 草地绿
    D: '#7a5230', // 泥土棕
    d: '#5f3f26', // 泥土暗棕
    R: '#4a3f7d', // 岛岩（紫岩）
    r: '#332a5c', // 岛岩暗部
    T: '#ece7f5', // 灯塔身亮部
    t: '#b7aed6', // 灯塔身暗部
    W: '#fff3c4', // 灯室灯光
    Y: '#ffe9a3', // 光束（半透明绘制）
    B: '#7fb4ff', // 青金石窗
    c: '#8d99cf' // 云
  }

  // 字符画：约 40 列 × 20 行（占位示意，正式插画可替换）
  const ART = [
    '..............Y................Y.................',
    '......cccc.....Y.......c.........Y...............',
    '................rrrr.....................cccc....',
    '..................TWWWWt................................',
    '........................TTtt................',
    '........................TTBt...........gg.........',
    '........................TTtt..........gDDg........',
    '........................TT.t.............r........',
    '........GGgGgGGgGgGGgGgGGgGgGGgGgGGgG............',
    '........DdDDDDdDDDDDDdDDDDDDDDdDDDDd.................',
    '........DDdDDDdDDdDDDDDDdDDDDDDdDDD..................',
    '.gggg.............................RRRR..............',
    '.gDDg....................RRRRRRRRRRRRRR.............',
    '..D......................RdddddddddddddR............',
    '...........................RRRRRRRRRRR..............',
    '.............................RRRRRRR.................',
    '...............................RRR...................',
    '................................r.....................',
    '....w.........u..........w...........u.........w......',
    '.........u..........w...........u..........w..........u',
    '..w..........u.........w...........u.........w.........'
  ]

  function draw() {
    const ROWS = ART.length
    const COLS = Math.max(...ART.map((row) => row.length))
    const SCALE = 10 // 每个"像素块"的逻辑尺寸
    const dpr = Math.min(window.devicePixelRatio || 1, 2)

    canvas.width = COLS * SCALE * dpr
    canvas.height = ROWS * SCALE * dpr

    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.scale(dpr, dpr)
    ctx.imageSmoothingEnabled = false

    // 灯室柔光（半透明垫底，制造"梦海夜色里的灯塔"氛围）
    ctx.globalAlpha = 0.14
    ctx.fillStyle = '#fff3c4'
    ctx.fillRect(21 * SCALE, 2 * SCALE, 9 * SCALE, 3 * SCALE)

    // 逐字符绘制色块
    for (let r = 0; r < ROWS; r++) {
      const row = ART[r]
      for (let c = 0; c < row.length; c++) {
        const color = COLORS[row[c]]
        if (!color) continue
        ctx.globalAlpha = row[c] === 'Y' ? 0.45 : 1
        ctx.fillStyle = color
        ctx.fillRect(c * SCALE, r * SCALE, SCALE, SCALE)
      }
    }
    ctx.globalAlpha = 1
  }

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            draw()
            observer.disconnect()
          }
        }
      },
      { rootMargin: '120px' }
    )
    observer.observe(canvas)
  } else {
    draw()
  }
})()