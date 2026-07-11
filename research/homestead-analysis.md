# Homestead Framework 模块化设计调研报告

**访问状态**：仓库 `https://github.com/NextAgentBC/homestead-framework` 公开（main 分支，AGPL-3.0），已完整读取源码。代码实际为 **19 个 style preset、15 种 block、12 个图文完整行业模板**。

**总体架构**：Next.js App Router（SSR）+ Flask/SQLAlchemy/PostgreSQL + OpenClaw agent。核心思想一句话：**页面 = 有序的 typed block 列表（结构），设计 = 独立的 token profile（皮肤），二者完全解耦，全部通过 REST API 即时读写**；AI 通过一层 "skill"（自然语言触发说明书）把用户请求路由到具体 API 调用。

---

## 一、15 种板块积木（Blocks）

定义于 `backend/app/services/block_service.py` 的 `BLOCK_MANIFEST`，每个 block 声明 `type / label / category / description / variants（第一个为默认）/ fields（带类型和说明）/ 默认内容`。**前端和 AI 都从这份 manifest 发现能力**（manifest-driven）。

| type | 名称 | variants | 关键 content 字段 | 带图 |
|---|---|---|---|---|
| `hero` | Hero | `split` / `centered` / `fullbleed` | badge, kicker, headline, headlineAccent, subhead, image, imageFocal, imageAlt, imagePrompt, cta, secondaryCta | ✅ |
| `stats` | Stats / KPIs | default | items{value, label} | |
| `logos` | Logo / trust strip | default | heading, items{label} | |
| `features` | Features | `cards` / `minimal` | heading, subhead, items{icon, title, body} | |
| `problem` | Problem / pain points | `cards` | 同 features | |
| `comparison` | Comparison (us vs. them) | default | heading, left{title, items[]}, right{...} | |
| `testimonials` | Testimonials | default | heading, items{quote, author, role, image, href} | ✅头像 |
| `pricing` | Pricing tiers | default | heading, subhead, items{name, price, period, features[], featured, cta} | |
| `faq` | FAQ | default | heading, items{q, a} | |
| `cta` | Call to action | `banner` | headline, subhead, image, imagePrompt, cta | ✅背景 |
| `section` | Custom section（柔性） | `grid` / `split` / `stack` / `banner` | eyebrow, heading, subhead, layout, items, cta | ✅ |
| `steps` | Steps / process | default | heading, subhead, items{title, body} | |
| `gallery` | Image gallery | `grid` | heading, subhead, items{image, caption, imagePrompt} | ✅ |
| `team` | Team | `cards` | heading, subhead, items{image, name, role, body} | ✅ |
| `banner` | Highlight banner | `default` / `tint` | icon, text, cta | |

分类维度 `category`：`header` / `content` / `conversion` / `media` / `custom`。图标库仅 8 个（`sparkles, mail, shield, gauge, layers, zap, book, cloud`）。

两个关键设计：
- **柔性 `section` block 是"无代码新版式"的逃生舱**：`layout` 支持 columns 1–4、align、media 位置、tone；截图还原（capture）功能把任意网页截图重建成这种 block 复用。
- **图槽 = 空 image + `imagePrompt`**：模板图槽默认留空但带提示词，前端把空槽渲染成"带提示词的设计占位图"；上传真图后占位自动消失。

另有 **PAGE_TEMPLATES** 用于子页脚手架：`home / about / services / solutions / pricing / landing / restaurant / clinic / law / construction`。

---

## 二、行业整页模板

代码实际 12 个：`beauty`（手写黄金标准）+ 11 个由 `_RICH_INDUSTRY_SPECS` 紧凑 spec 经工厂函数生成：`restaurant, healthcare, legal, fitness, education, realestate, creative, tech, nonprofit, finance, construction`。

**每个模板 = 固定的 9-block 首页序列**（block id 稳定如 `b_rest_hero`）：

```
1. hero (fullbleed, 全幅照片)  2. stats  3. features (cards, 服务)
4. gallery (grid, 4 图)  5. steps (流程)  6. testimonials
7. pricing  8. faq  9. cta (banner, 带背景图)
```

**新增一个行业只需一条 spec**：`prefix`、`hero`（badge/headline/accent/subhead/双 CTA）、`stats`（4 组）、`feat`（heading+3 卡）、`gallery`（heading+4 caption）、`steps`、`quotes`、`pricing`（3 档）、`faq`、`cta`、`imgs`（**6 个配图提示词**：hero 16:9 + 4 张 gallery 1:1 + cta 16:9）、`imageStyle`。

**行业别名映射** `INDUSTRY_STYLE_ALIASES`：几十个口语词归一到模板 key——plumbing/hvac/roofing 等 30+ trades 词 → `construction`；salon/spa/skincare → `beauty`；saas/startup/ai → `tech`。未匹配行业退回默认版式 + 定制配色。

---

## 三、主题系统（一键换肤）

**19 个 preset**。每个 preset 是完整包：

```python
"minimal": {
  "name": "Aurora — Minimal",
  "personality": "calm, spacious, premium, confident",
  "tokens": { colors, typography, radius, layout },
  "voice": { "headlineStyle": ..., "tone": ... },
  "sections": [ ...整套首页 block 序列... ]   # 主题自带默认首页编排
}
```

18 个具名主题：Aurora(minimal)、Eclipse(bold-dark)、Atelier(editorial)、Meridian(corporate)、Nimbus(tech)、Vitalis(healthcare)、Saffron(restaurant)、Cornerstone(realestate)、Ignite(fitness)、Lumière(beauty)、Sterling(legal)、Kinetic(creative)、Onyx(luxe)、Scholar(education)、Grove(nonprofit)、Vault(finance)、Pop(playful)、Pulse(neon)。差异维度：**配色 + 明/暗模式 + 字体对 + hero 风格 + 段落编排**。

**Design tokens**：
- `colors`（12 个）：`ink, muted, paper, surface, line, primary, accent, highlight, link` + **暗对比三件套 `surfaceInverse` / `inkInverse` / `onPrimary`**——这是"浅色主题里也能放暗色 hero/CTA 带、且暗色不硬编码"的关键。
- `typography`：`body` / `heading`（+mono），6 档字体常量：SANS(Inter) / GROTESK(Space Grotesk) / SERIF(Spectral) / FRAUNCES(Fraunces) / CONDENSED(Oswald) / MONO。
- `radius`：`card / control / pill`。
- `layout`：`density / heroMinHeight / sectionGap / contentMaxWidth / cardPadding`。
- `voice`：`headlineStyle / tone`（给 AI 写文案用的非视觉 token）。

**落地方式**：`designCssVariables()` 把 token 一一映射为 CSS 变量（`--color-ink`、`--font-heading`、`--radius-card`…），注入根节点；组件零硬编码样式。暗色模式没有独立开关——暗主题就是 paper/ink 反转的一组 token 值。还有竞品分析接口：接受竞品观察生成不撞脸配色。

---

## 四、聊天驱动编辑的架构

```
用户消息 → agent（装了 skills）→ skill = 自然语言路由说明书 → REST API → DB → SSR 渲染
```

**支撑机制**（让"聊天改站"可靠的关键）：
- **Compose 协议**：block 有稳定 id；`position` 支持 `start/end/index/after:<id>/before:<id>`；content 深合并；batch 原子多步。Skill 强制"先 GET 目录和现状、拿到 id 再写"。
- **Revisions/undo**：每次写操作前自动快照；一句话撤销。
- **rebrand + consistency audit（机器可查的"完成定义"）**：一次原子调用换整站行业；audit 逐项报 `structural_drift / missing_translation / language_mismatch / industry_residue`，**循环修到 `ok:true` 才算完**——防止 AI"改一半"。
- **Capture + patterns**：截图 → 重建为柔性 section block（自动套当前 token，"灵感而非像素复制"）→ 沉淀为可复用模式。
- **访客聊天大脑与编辑大脑分离**：客服是一次性无工具补全（防注入），prompt 只含公开站点知识。

---

## 五、内建功能

- **SEO/GEO**：纯函数 JSON-LD builder——LocalBusiness（每页渲染一次，其他节点用 `@id` 引用）+ Service + FAQPage + BreadcrumbList，由 NAP 数据驱动；**刻意不输出 AggregateRating/Review**（自评星标违反 Google 政策）。sitemap 按 locale×页面生成；robots；llms.txt 路由；全站 SSR（AI 爬虫不执行 JS）；每页 canonical + hreflang。
- **双语路由**：`/[locale]/` 动态段，路径式 `/zh` 利于 SEO。内容翻译不是独立表：各模型带 `i18n` JSON 列，按 locale 取值、缺失回退默认语言；**AI 本身就是译者**。
- **AI 博客**：DeepSeek 每日定时生成（无 key 时确定性 fallback）。
- **联系/客服**：聊天气泡（中英自适应）+ 联系表单（线索推 Telegram）+ 邮件订阅。
- **媒体**：仅上传，魔术字节校验，≤10MB。

---

## 六、对"静态优先简化版"最值得移植的设计决策

1. **结构与皮肤彻底分离**：页面 = `[{id, type, variant, content}]`；主题 = token 集 → CSS 变量。静态系统可直接用同一数据模型，构建期渲染。
2. **单一 manifest 驱动一切**：block 目录一处定义，渲染器、AI 技能、文档、校验全部从它派生——module catalog 就应该是这份 manifest。
3. **主题 = tokens + voice + 默认编排** 三合一；12 色 token 里的暗对比三件套值得照抄。
4. **行业模板 = 固定 9-block 骨架 × 紧凑文案 spec × 6 个 imagePrompt**，新行业只加一条数据不加代码；空图槽渲染成带提示词的占位图。
5. **给 AI 的可靠性三件套**：稳定 block id + 每次写前快照可 undo + 机器可查的 consistency audit——聊天驱动编辑不翻车靠的是这三样。
