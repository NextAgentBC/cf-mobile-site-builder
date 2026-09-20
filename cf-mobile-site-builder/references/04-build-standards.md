# 04 · 代码生成规范（Build Standards）

> **什么时候读我**：阶段 4 开始写代码之前，从头到尾过一遍；写完代码后用 §8 自检清单逐项验收。
> 模块字段与行业文案配方见 `03-module-library.md`；SEO/GEO 代码片段见 `05-seo-geo.md`；
> 可直接打开对照的完整样例见 `../assets/template-single-page.html`。

本文只管"怎么写代码"：文件怎么组织、HTML 骨架怎么搭、主题 token 怎么落成 CSS 变量、
模块怎么渲染、图片怎么处理、性能与可访问性的硬指标、JS 什么时候才允许写。

---

## 1. 文件策略：默认一个 index.html

**默认交付物 = 单个 `index.html`：CSS 全部内联在 `<head>` 的 `<style>` 里，零 JS（或 §7 白名单内的最少 JS）。**

为什么单文件（四个理由都来自本 skill 的真实约束）：

1. **手机上传最简**。模式 B 用户要在手机浏览器的 dashboard 里拖拽上传，文件越少越不会漏传、错传；纯聊天交付时"复制一整段代码"也只有单文件做得到。
2. **AI 爬虫只读初始 HTML**。主要 AI 爬虫（GPTBot、ClaudeBot、PerplexityBot 等）都不执行 JavaScript——内联的静态 HTML 就是它们看到的全部，也就是 GEO 的全部（详见 `05-seo-geo.md`）。
3. **加载快**。一个请求拿到全部渲染所需内容，没有 CSS/JS 级联请求，LCP 天然占优。
4. **聊天改版容易定位**。阶段 7 的迭代靠模块锚点（§4.1）在同一个文件里增删改，不用跨文件追样式和引用。

**什么时候才拆多文件**：

| 场景 | 拆法 |
| --- | --- |
| 多页站（首页 + 服务页 + 关于页…） | 每页一个 `.html`。≤4 页时每页各自内联同一份 token 块（复制成本低，改版仍是单文件思维）；≥5 页再抽公共 `styles.css` |
| 双语路径版（`/` 中文 + `/en/` 英文） | 每个语言一个目录各放一个 `index.html`，hreflang 双向互链（写法见 `05-seo-geo.md`） |
| 表单等动态功能 | Worker / Functions 代码天然是独立文件（见 `07-dynamic-and-domain.md`） |
| sitemap.xml、robots.txt | 阶段 5 生成，本来就是独立文件 |
| 真实图片 | 永远是独立文件。**禁止把图片 base64 内联进 HTML**——会把文件撑到无法在聊天里传输，还破坏缓存 |

提醒：模式 B 的 dashboard 拖拽上传上限是 1,000 个文件，小站远用不完，但别生成碎文件去逼近它。

---

## 2. 文档骨架

`<head>` 内元素**按固定顺序**生成（charset/viewport 必须最先，样式放最后）：

1. `<meta charset="utf-8">`
2. `<meta name="viewport" content="width=device-width, initial-scale=1">`
3. `<title>` —— 每页唯一，模式"核心服务 – 品牌名"，中文建议 ≤30 个汉字
4. `<meta name="description">` —— 每页唯一、事实性概括页面内容（Google 可能改写 snippet，仍要认真写）
5. `<link rel="canonical" href="绝对URL">` —— 生成阶段先用占位 `https://example.com/`，阶段 6 拿到真实子域后**全局替换**
6. Open Graph + Twitter Card 全套（控制社交/IM 分享卡片外观）
7. JSON-LD `<script type="application/ld+json">` 占位（类型选择与字段规则在 `05-seo-geo.md`；NAP 必须与页脚可见文字逐字一致）
8. 主题 token `<style>` 块（§3）

`<body>` 用 landmark 结构——AI 爬虫不执行 JS，语义结构就是它们眼里信息架构的全部：

```html
<!DOCTYPE html>
<html lang="zh">  <!-- 按站点主语言写 zh / en；中英混排的单页只标主语言 -->
  <head>
    …上面 8 项，按序…
  </head>
  <body>
    <header>…品牌 + 锚点导航（页面框架，不算模块，见 §4.1）…</header>
    <main>
      <!-- module:hero start -->
      <section>…每个模块一个 section，锚点注释包裹…</section>
      <!-- module:hero end -->
      …其余模块…
    </main>
    <footer>…footer 模块（含可见 NAP）…</footer>
  </body>
</html>
```

硬规则：

- **每页恰好一个 `<h1>`，放在 hero 模块里**；其余模块标题从 `<h2>` 开始，卡片/子项用 `<h3>`，层级不跳级。
- `html lang` 按站点主语言写，别漏——它同时影响搜索引擎、读屏器和浏览器翻译。

---

## 3. 主题 token 块：换主题 = 只换 :root

所有颜色、字体、圆角、布局尺寸都定义为 `:root` 里的 CSS 变量；模块 CSS 只引用变量。
**效果：用户说"换个颜色 / 换套主题"时，你只把 :root 里颜色/字体/圆角变量的值替换成 `03-module-library.md` 主题库里的另一套，其余代码一行不动。`--layout-*` 四个布局变量与主题无关——换主题时必须保留原值，删了它们手机端间距会静默塌陷。**

变量命名与 03 的主题库完全一致。映射规则：token 名（camelCase）→ CSS 变量（kebab-case）：

**颜色（12 个，一个都不能少）**

| token | CSS 变量 | 用途 |
| --- | --- | --- |
| ink | `--color-ink` | 正文文字（浅底上） |
| muted | `--color-muted` | 次要文字、说明、图注 |
| paper | `--color-paper` | 页面底色 |
| surface | `--color-surface` | 卡片/面板底色 |
| line | `--color-line` | 边框、分隔线 |
| primary | `--color-primary` | 主按钮、品牌主色 |
| accent | `--color-accent` | 点缀色（图标、引用条、小标签）——只做装饰，不做正文色 |
| highlight | `--color-highlight` | 浅色高亮底（强调条、标签底色） |
| link | `--color-link` | 链接文字 |
| surfaceInverse | `--color-surface-inverse` | 暗色带背景 |
| inkInverse | `--color-ink-inverse` | 暗色带上的文字 |
| onPrimary | `--color-on-primary` | primary 底上的文字（按钮字色） |

**字体 / 圆角 / 布局**

| token | CSS 变量 | 说明 |
| --- | --- | --- |
| typography.body | `--font-body` | 正文字体栈（默认系统栈，见 §6） |
| typography.heading | `--font-heading` | 标题字体栈（系统栈主题下通常 = body） |
| radius.card | `--radius-card` | 卡片圆角 |
| radius.control | `--radius-control` | 输入框/小控件圆角 |
| radius.pill | `--radius-pill` | 按钮/胶囊圆角（999px = 全圆） |
| layout.sectionGap | `--layout-section-gap` | 模块垂直间距（唯一间距来源，见 §4.3） |
| layout.contentMaxWidth | `--layout-content-max-width` | 内容最大宽度 |
| layout.cardPadding | `--layout-card-padding` | 卡片内边距 |
| layout.heroMinHeight | `--layout-hero-min-height` | hero 最小高度 |

**暗对比三件套的用法（surfaceInverse / inkInverse / onPrimary）**

浅色主题的页面里也需要暗色段落（fullbleed hero、CTA 带、页脚）制造节奏。规则：

- 给该 `<section>` 加一个暗色带 class（模板用 `.band-dark`）：背景 `--color-surface-inverse`，文字 `--color-ink-inverse`。
- 暗色带内**禁止**再用 ink / muted（那是浅底专用色）；次要文字用 inkInverse 配不低于 0.8 的 opacity。
- 一切 primary 底的按钮，字色一律 `--color-on-primary`——浅底暗底通用，换主题不用改按钮。

这样换主题时暗色带自动跟着换，永远不会冒出写死的 `#111`。

**想要更强的质感**（玻璃面、受光边、颗粒、染色投影、滚动阻尼）——那是一套额外的 `--glass-*` token 和一份动效分档规范，在 `09-motion-and-material.md`。默认不读：04 的标准本身已经干净好看，09 只在用户说"再高级一点 / 太素了"时才展开。它同样遵守下面这条硬规则。

**硬规则：除 `:root` 块以外，整个文件不允许出现任何色值字面量**（`#hex`、`rgb()`、`hsl()`）。
`transparent` 和 `currentColor` 不算色值，可以用。

---

## 4. 模块渲染规范

### 4.1 锚点：每个模块用注释对包裹

```html
<!-- module:hero start -->
<section class="module hero band-dark">…</section>
<!-- module:hero end -->
```

- type 用 03 manifest 里的模块 type：`hero / stats / logos / features / problem / steps / gallery / menu-or-pricing / testimonials / team / faq / contact / cta / footer`。
- 同一 type 在一页出现多次时，从第二个起加序号：`module:gallery-2`。
- 锚点放在模块最外层元素**之外**。它是阶段 7 聊天改版的定位手段：删模块 = 删除两条锚点及其间整段；改模块 = 只动锚点内部；插模块 = 在上一个 `end` 与下一个 `start` 之间插入完整的锚点段。
- 顶部导航 `<header>` 属于页面框架，不算模块、不加锚点；简单单页站导航只放品牌 + 3~4 个锚点链接即可。

### 4.2 皮肤零硬编码

模块内部（HTML 的 style 属性与所有 CSS 规则）只用 `var(--…)`，不写死颜色、字体、圆角。
唯一例外：结构性尺寸可以写字面量（如 1px 边框宽、44px 触控目标、20px 内边距）。

### 4.3 间距统一

模块之间的垂直距离由 `--layout-section-gap` 一处控制。模板做法：

```css
.module { padding-block: var(--layout-section-gap); }
@media (min-width: 720px) { :root { --layout-section-gap: 64px; } }
```

不允许各模块自带 margin 花式间距——用户说"太挤了/太松了"时只改一个变量就能全站生效。

### 4.4 响应式：移动优先、一个断点

- 所有布局**默认单列**（默认态就是手机的样子），不写 max-width 降级样式。
- 只在 `@media (min-width: 720px)` 里把网格展开为 2/3/4 列（`display: grid` + `gap`）。
- 点按目标（按钮、summary、导航链接）最小 44px 高——这套站的用户几乎全在手机上点。
- 正文字号 ≥16px：小于 16px 在手机上难读，iOS 里还会触发表单自动放大。
- 标题用 `clamp()` 做流式字号，不写多套断点字号。

---

## 5. 图片规范

### 5.1 有真图时的 `<img>` 规则

| 规则 | 写法 | 为什么 |
| --- | --- | --- |
| 必写宽高 | `width="1600" height="900"`（图片固有像素） | 浏览器提前锁定宽高比，防 CLS（目标 ≤0.1）；显示尺寸交给 CSS `max-width:100%; height:auto` |
| 必写 alt | 描述性、贴合上下文，不堆关键词 | 可访问性 + 图片搜索 |
| 首屏 hero 图 | 加 `fetchpriority="high"`，**禁止** `loading="lazy"` | hero 图几乎总是 LCP 元素（目标 ≤2.5s），懒加载会直接拖慢它 |
| 折叠线以下的图 | 加 `loading="lazy"` | 省首屏带宽 |
| 格式 | 优先 WebP（AVIF 亦可） | 同画质体积更小。用户手机直出的照片动辄好几 MB，上传前必须压缩 |

fullbleed hero 用真图的实现：`<img>` 绝对定位铺满容器 + 深色渐变遮罩层，文字仍用 `--color-ink-inverse`；
没图的阶段直接用 `--color-surface-inverse` 纯色底，版式照样成立（模板即此写法）。

### 5.2 没有真图时：占位图槽（与 03 的 imagePrompt 约定一致）

用户没给图的槽位，渲染成"带 AI 配图提示词的虚线占位框"。**绝不引用不存在的图片路径或任何外链图**——页面必须离线可开、无死链：

```html
<div class="img-slot" style="aspect-ratio: 16 / 9">
  <p><strong>[ 配图槽 · 16:9 ]</strong>AI 提示词：黄昏暖光下的街角咖啡馆门面，木质招牌，玻璃窗透出暖黄灯光</p>
</div>
```

- `.img-slot` 样式：2px 虚线边框（`--color-line`）、`--color-surface` 底、`--color-muted` 文字、`--radius-card` 圆角、内容居中；暗色带内换 inkInverse 描边（完整 CSS 见模板）。
- 宽高比用 `aspect-ratio` 给定（inline style 或模块 CSS 都行），占位阶段就不发生布局跳动。
- 提示词直接可见：用户截屏就能拿去生成配图，你后续也能从页面上读回"这里该放什么图"。
- 比例沿用 03 配方的约定：hero / cta 16:9，gallery 1:1。
- 拿到真图后：**整个 div 替换**为一个符合 §5.1 的 `<img>`。

---

## 6. 性能与可访问性硬指标

性能预算对应 Core Web Vitals 现行指标：LCP ≤2.5s、INP ≤200ms、CLS ≤0.1。静态站做到以下几条基本满分：

- **零外部 JS 框架、零外部 CSS、零外部字体**——页面除图片外不发起任何第三方请求，断网打开本地文件也应完整渲染。
- 字体用系统栈（免下载、零布局跳动，中英文在各平台都有高质量默认字体）：

  ```css
  --font-body: system-ui, -apple-system, "Segoe UI", Roboto, "PingFang SC",
    "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif;
  ```

  （在调研给出的最小栈 system-ui / -apple-system / PingFang SC / Microsoft YaHei 基础上，补齐 Windows 与 Android 的常见字体。）
- 图片按 §5 处理——它是静态站唯一的重资源。
- 交付后引导用户用 https://pagespeed.web.dev 实测（阶段 6 的验证清单里有）。

可访问性（AA 级）：

- **文本对比度 ≥4.5:1**；大字号文本（≥24px，或 ≥18.5px 加粗）≥3:1。03 的主题库已按 AA 校过；自定义配色必须验算，拿不准就把文字色加深。
- **键盘焦点可见**：全局 `:focus-visible { outline: 3px solid var(--color-primary); outline-offset: 2px; }`；禁止 `outline: none` 又不给替代样式。
- **尊重动效偏好**：

  ```css
  @media (prefers-reduced-motion: reduce) {
    html { scroll-behavior: auto; }
    *, *::before, *::after {
      animation-duration: 0.01ms !important;
      transition-duration: 0.01ms !important;
    }
  }
  ```

- NAP 用 `<address>`（记得 `font-style: normal`），导航用 `<nav>`，FAQ 用 `<details>/<summary>`。
- 电话一律写成链接：`<a href="tel:+16045550136">+1-604-555-0136</a>`——`tel:` 后是带国家码、无空格无连字符的号码。手机用户一点即拨，这是本 skill 用户最常见的转化动作。
- 地图给**通用 URL 链接**（如 `https://www.google.com/maps?q=URL编码的完整地址`），不要内嵌地图 iframe：零 JS、零第三方请求，点开直接进导航 App。

---

## 7. JS 使用白名单：能 CSS / 原生 HTML 就不写 JS

原则：AI 爬虫不执行 JS，所以**任何内容都不允许依赖 JS 才能出现**；JS 只允许做纯交互增强，且脚本失效时页面必须依然完整可读（渐进增强）。

| 需求 | 首选（零 JS） | 允许的 JS 兜底 |
| --- | --- | --- |
| FAQ 折叠 | 原生 `<details>/<summary>`：语义正确、可键盘操作、内容始终在 HTML 里 | 不需要 JS |
| 平滑滚动到锚点 | CSS `html { scroll-behavior: smooth; }` + reduced-motion 覆盖 | 不需要 JS |
| 汉堡菜单开合 | 先自问：单页站导航 ≤4 个锚点链接，直接横排就好，多数站根本不需要汉堡 | 确实是多页多项时：≤15 行内联原生 JS，只切换 `aria-expanded` 和一个 class，零依赖 |
| 滚动出场 / 淡入 | CSS `animation-timeline: view()`（浏览器在合成线程跑，比任何 JS 都省电），外面套 `@supports` + reduced-motion | 不需要 JS |
| 滚动阻尼 / 区块呼吸 | 没有纯 CSS 方案 | 只有用户明确要"跟手的重量感"时：`09-motion-and-material.md` §6 那段 ≤35 行内联脚本，自带掉帧退场；不要自己另写一份 |

白名单以外的 JS（轮播、动画库、统计脚本、聊天挂件、cookie 弹窗…）一律不写。
用户要求的动态功能（表单、预约、留言）走 `07-dynamic-and-domain.md` 的架构升级路径，不往静态页里塞脚本。**例外**：07 的联系表单自带一小段提交用 fetch 脚本——那属于动态路径的组成部分，允许；它同样遵守渐进增强（脚本失效时电话/微信等联系方式仍完整可见）。

---

## 8. 交付前自检清单

写完代码、给用户看或部署之前，**逐项过一遍**（`../assets/template-single-page.html` 就是按这张表写成的，可对照）：

- [ ] **可解析**：标签全部闭合、属性引号配对、id 唯一。能执行命令就用手边的 HTML 校验工具跑一遍；至少在浏览器打开确认无错乱。
- [ ] **锚点成对**：每个模块的 `start` / `end` 一一配对、互不交叉，type 名与 03 一致。
- [ ] **零硬编码色**：全文搜索 `#`（色值）、`rgb(`、`hsl(`，只允许命中 `:root` 块。
- [ ] **head 齐全**：charset、viewport、title（唯一、≤30 汉字）、description（唯一）、canonical（绝对 URL）、OG/Twitter、JSON-LD，顺序按 §2。
- [ ] **一个 h1**：位于 hero；标题层级不跳级。
- [ ] **图片合规**：每个 `<img>` 有 width / height / alt；hero 图 `fetchpriority="high"` 且无 lazy；折下图 `loading="lazy"`；无图槽位是带提示词的占位 div，全文无死链图片路径。
- [ ] **电话可拨**：所有电话都是 `tel:` 链接，号码带国家码、无空格。
- [ ] **地图是通用 URL**：普通 `<a>` 链接，不是 iframe。
- [ ] **NAP 逐字一致**：页脚可见 NAP = JSON-LD 里的 name/address/telephone = 用户提供的原文（阶段 5 还会再对照 GBP）。
- [ ] **零外部依赖**：无任何 CDN 脚本/样式/字体请求。
- [ ] **移动可用**：点按目标 ≥44px，正文 ≥16px，320px 宽度下无横向滚动。
- [ ] **动效与焦点**：prefers-reduced-motion 覆盖存在；用 Tab 遍历时每个可交互元素都有可见焦点。
- [ ] **卡片不是纯白**：`--color-surface` 与 `--color-paper` 同色系且有 3–6% 明度差（见 03 主题库）。
- [ ] **模糊有上限**：`backdrop-filter` 全文 ≤2 处且只在吸顶/吸底元素上（用了 09 才需要看这条）。

全部通过后，进入阶段 5 按 `05-seo-geo.md` 补 sitemap / robots 并校验 JSON-LD，再进入 `06-deploy.md` 部署。
