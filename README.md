# Dreamisle 官网 · 静态预览仓

梦想屿（Dreamisle）——Minecraft「肉鸽 + 大世界 MMO」服务器官网的 **GitHub Pages 静态预览**：
**<https://dreamisle-lab.github.io/dreamisle-site/>**

> ⚠️ 本仓库只放**构建产物快照**，由源码仓私有仓库 `Dreamisle-Lab/website` 的 CI 自动发布（workflow 住在源码仓）。
> **请勿直接在本仓提交或修改页面**——任何手工改动都会在下次自动发布时被构建产物覆盖。要改官网请走源码仓。

## 当前阶段

**内测开发中，公测时间待定**（白名单准入）。全站已设置 noindex（`robots.txt` + 各页面 robots meta），搜索引擎不收录；预览仅供团队与受邀玩家查看。

## 快照如何更新（全自动）

源码仓 `website` 合入 `main` 后由 GitHub Actions 自动执行：

1. **门禁**：`changelog.json` 结构校验（日期格式 / 类型枚举 / 必填字段）→ Vite 构建 → 产物完整性检查（页面非空、资源齐全，防「误推空内容」事故重演）。
2. **发布**：以构建产物为唯一事实来源镜像同步本仓主分支；产物与线上一致时自动跳过提交。
3. 自动提交者显示为 `github-actions[bot]`，提交信息附带源码版本号，可溯源。

## 目录说明

| 路径 | 内容 |
| --- | --- |
| `index.html` / `play.html` / `changelog.html` / `faq.html` / `join.html` / `404.html` | 构建产物页面（相对路径引用，可任意子路径托管） |
| `poster.html` | QQ 群分享海报页 |
| `assets/` `scripts/` `fonts/` `img/` | 构建产物的静态资源 |
| `changelog.json` | 「服务器动态」数据源（源头在源码仓，经 CI 门禁校验） |
| `robots.txt` | noindex 策略 |

## 许可与第三方素材

- 本站品牌素材（名称、LOGO、文案、视觉设计与代码产物）版权归 **Dreamisle Lab** 所有，详见 [LICENSE](./LICENSE)。
- 内置字体遵循各自开源许可（均为 SIL OFL 1.1），许可证文本随产物分发于 `fonts/` 目录。

## 反馈

玩家加群二维码见「加入我们」页；官网问题请联系 Dreamisle Lab 团队。
