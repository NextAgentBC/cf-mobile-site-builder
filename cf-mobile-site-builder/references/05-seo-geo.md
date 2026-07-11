# 05 · SEO + GEO（AI 搜索）执行清单

> **什么时候读我**：阶段 5——网站代码已生成、部署之前。
> 用法：§1–§5 是部署前动作，按优先级 1→5 直接执行，不必逐项征求用户同意，做完一次性汇报改了什么；§6 是上线后动作（阶段 6 部署成功后回到本文件，引导用户在手机上完成）；§7 可选项、§8 预期管理话术。
> 事实核实于 2026-07，来源为 Google Search Central / OpenAI / Anthropic / Perplexity 官方文档及具名研究；[经验值] = 行业经验数字，[存疑] = 未获官方证实。

---

## 0. 核心认知（动手前先校准）

这三条解释了本清单为什么长这样。用户若问"AI 搜索优化是不是要另做一套"，也用它们回答。

1. **GEO 本质仍是 SEO。** Google 2026-05 发布的官方生成式 AI 优化指南明确：出现在 AI Overviews / AI Mode 没有任何额外要求——不需要 llms.txt、不需要特殊 AI markup、不需要把内容切块；把常规 SEO 做好即可（https://developers.google.com/search/docs/fundamentals/ai-optimization-guide）。
2. **主流 AI 爬虫不执行 JavaScript。** 对 5 亿+ 请求的分析显示，GPTBot、ClaudeBot、PerplexityBot 等主要 AI 爬虫均只读原始 HTML（https://vercel.com/blog/the-rise-of-the-ai-crawler）。静态 HTML 里有什么，AI 就知道什么；客户端 JS 渲染的内容对 AI 完全不存在。本 skill 的静态单文件架构天生占优——前提是所有关键信息都直接写在 HTML 里。
3. **ChatGPT 可见性 ≈ Bing 可见性。** Seer Interactive 研究：87% 的 ChatGPT 搜索引用与 Bing 前列结果重合。所以"提交 Bing Webmaster Tools"不是可选项，而是 GEO 的实际动作（做法见 §6.3，从 GSC 一键导入，1 分钟）。

---

## 1. On-page 基础校验（优先级 1）

**做什么**：逐项核对下表。生成规范（`04-build-standards.md`）与模板（`../assets/template-single-page.html`）应已包含全部项——此处是部署前最后校验，发现缺漏直接修复。

**为什么**：这层是一切的地基。AI 爬虫只看得见原始 HTML（认知 #2），语义结构就是它们眼中的全部信息架构。

| 检查项 | 标准 | 备注 |
|---|---|---|
| `<title>` | 每页唯一；模式 `核心服务 – 品牌名`；不堆关键词 | 桌面约 600px 像素截断 ≈ 英文 50–60 字符 [经验值]；中文 ≤ 30 字 [经验值] |
| `<meta name="description">` | 每页唯一，事实性概括本页内容 | 英文约 120–158 字符 [经验值]。非排名因素，Google 改写率约 62–70%，但写好可争取展示控制权 |
| canonical | `<link rel="canonical" href="...">` 自引用，**必须绝对 URL** | 统一 https/www/尾斜杠变体 |
| viewport | `<meta name="viewport" content="width=device-width, initial-scale=1">` | Google 已全面移动优先索引 |
| 语义 landmark | `<header>` `<nav>` `<main>` `<footer>` 齐全，模块包在正确 landmark 内 | AI 眼中的信息架构就是这层 |
| 标题层级 | 全页**仅一个 `<h1>`**（通常在 hero），h2/h3 不跳级 | |
| 图片 alt | 每张图有描述性 alt，贴合上下文，不堆关键词 | 文件名也应有意义（`shuizhuyu.webp` 优于 `IMG_2031.jpg`） |

`<head>` 参考写法（示例，域名以实际部署地址为准）：

```html
<title>川菜堂食与外卖 – 老王川菜馆（温哥华）</title>
<meta name="description" content="老王川菜馆位于温哥华 Main St，主打水煮鱼、麻婆豆腐，提供堂食与外卖，周一至周五 11:00 开门。">
<link rel="canonical" href="https://wangsichuan.pages.dev/">
<meta name="viewport" content="width=device-width, initial-scale=1">
```

注意两点：
- canonical 的绝对 URL 要等部署项目名确定后才能写死。若部署时子域变了，回来同步改三处：canonical、sitemap.xml、JSON-LD 的 `url`。
- 双语两页站：两页的 title / description 各自独立撰写，不要互相复制。

---

## 2. sitemap.xml + robots.txt（优先级 2）

**做什么**：在站点根目录（与 index.html 同级）加两个纯文本文件，随站点一起部署。
**为什么**：sitemap 主动告诉搜索引擎有哪些页面；robots.txt 声明爬虫政策。本 skill 默认政策是全放行——这正是对所有 AI 爬虫最友好的姿态，也是零维护的。

**sitemap.xml 最小正确模板**（单页站删掉第二个 `<url>`；双语两页保留两个）：

```xml
<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://example.com/</loc>
    <lastmod>2026-07-01</lastmod>
  </url>
  <url>
    <loc>https://example.com/en/</loc>
    <lastmod>2026-07-01</lastmod>
  </url>
</urlset>
```

- `<loc>` 换成实际部署 URL；`<lastmod>` 只在内容真实变更时更新。
- `priority` / `changefreq` Google 一律忽略，不写。
- ≤500 页且内链完整的小站理论上可以没有 sitemap，但成本为零，照做。

**robots.txt 最小正确模板**：

```
User-agent: *
Allow: /

Sitemap: https://example.com/sitemap.xml
```

**关键事实**：没有 robots.txt 或规则为空 = 默认全部放行。上面这份文件对所有 AI 爬虫都是放行的——**只要没写任何 Disallow，就无需为任何 AI bot 写例外规则**。只有当业主明确要屏蔽某些内容时，才需要按下表做决策：

| 类别 | User-agent | 屏蔽后果 | 建议 |
|---|---|---|---|
| AI 搜索收录 | `OAI-SearchBot`、`Claude-SearchBot`、`PerplexityBot`、`bingbot` | 从对应 AI 搜索答案中消失 | **必须放行** |
| 用户实时取回 | `ChatGPT-User`、`Claude-User`、`Perplexity-User` | 用户让 AI 打开你的页面时失败 | 放行 |
| 模型训练 | `GPTBot`、`ClaudeBot`、`Google-Extended`、`CCBot` | 内容不进训练集；**不影响** AI 搜索收录 | 业主自行取舍；想最大化被 AI 提及则放行 |

补充三个官方口径：
- Google 特例：AI Overviews 由 **Googlebot** 控制——屏蔽 Googlebot 等于退出整个 Google 搜索；`Google-Extended` 只管训练，不影响 AI Overviews。
- OpenAI 官方确认：屏蔽 `OAI-SearchBot` 的站点不会出现在 ChatGPT 搜索答案中；`GPTBot`（训练）与搜索收录相互独立（https://developers.openai.com/api/docs/bots）。
- `Perplexity-User` 一般无视 robots.txt——用户主动让它打开页面时它照来（https://docs.perplexity.ai/guides/bots）。

**Cloudflare 侧检查（常见故障点）**：CDN/WAF 可能在 robots.txt 之外默认拦截 AI bot——robots 写得再友好，防火墙拦了也是白搭。若站点绑定了自定义域（阶段 8 之后），提醒用户到 dashboard 对应域名下 **Security** → **Bots** 检查有没有拦截 AI 爬虫的开关，按上表意愿放行。只用免费子域时一般没有这层可配置项，先不用管；接入自定义域后记得回来查一次。

---

## 3. JSON-LD 结构化数据（优先级 3）

**做什么**：按选型表挑一个类型，写一段 `<script type="application/ld+json">` 放进 `<head>` 或 `<body>`（Google 首选 JSON-LD 格式，两个位置均可）。
**为什么**：结构化数据让 Google 与 AI 无歧义地读懂"这是谁、在哪、干什么、几点开门"——对本地生意，这是地图与 AI 推荐的原料。

**选型表**：

| 业务形态 | 用什么类型 | 要点 |
|---|---|---|
| 有实体位置或服务区域（店面、诊所、上门服务） | **LocalBusiness 的最具体子类型**：`Restaurant`、`MedicalClinic` / `Dentist`（上级 `MedicalBusiness`）、`Store`、`ProfessionalService`（家政/装修等）、`RealEstateAgent`、`LegalService`… | 富结果要求 `name` + `address` 必填；推荐 `telephone`、`geo`、`url`、`openingHoursSpecification`、`priceRange`、`image`。找不到对口子类型就用 `LocalBusiness` 本身 |
| 纯线上业务，无实体位置 | `Organization` | `logo` + `sameAs`（官方社交账号）建立实体 |
| 个人站 / 作品集 | `Person` | 价值在实体识别；`sameAs` 关联社交账号 |

**LocalBusiness 完整示例**（Restaurant 子类型，字段替换成用户真实信息）：

```html
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "Restaurant",
  "name": "老王川菜馆 Wang's Sichuan Kitchen",
  "url": "https://example.com/",
  "telephone": "+1-604-555-0123",
  "image": "https://example.com/img/storefront.jpg",
  "priceRange": "$$",
  "address": {
    "@type": "PostalAddress",
    "streetAddress": "123 Main St",
    "addressLocality": "Vancouver",
    "addressRegion": "BC",
    "postalCode": "V5K 0A1",
    "addressCountry": "CA"
  },
  "geo": { "@type": "GeoCoordinates", "latitude": 49.2827, "longitude": -123.1207 },
  "openingHoursSpecification": [
    { "@type": "OpeningHoursSpecification",
      "dayOfWeek": ["Monday","Tuesday","Wednesday","Thursday","Friday"],
      "opens": "11:00", "closes": "21:30" },
    { "@type": "OpeningHoursSpecification",
      "dayOfWeek": ["Saturday","Sunday"],
      "opens": "12:00", "closes": "22:00" }
  ],
  "servesCuisine": "Sichuan",
  "sameAs": [
    "https://www.instagram.com/wangsichuan",
    "https://www.yelp.com/biz/wangs-sichuan-kitchen"
  ]
}
</script>
```

**红线（必须遵守）**：
1. **markup 必须与页面可见内容一致**（Google 硬性政策）。JSON-LD 里写的每个事实，页面上都要看得见。操作顺序因此是：先把地址、电话、营业时间写进页脚可见文本，再写 JSON-LD。footer 模块自带 NAP 槽位（见 `03-module-library.md`）——确认填的是真实信息而非占位符。
2. **别加自评星标**：不要给自己的业务写 `aggregateRating` / `Review` markup。评分应来自 Google/Yelp 等平台的真实评价，自评无效且有违规风险。
3. **NAP 三处逐字一致**：页脚可见文本 / JSON-LD / Google Business Profile（以及 Yelp 等目录）中的名称、地址、电话必须**逐字**相同——`123 Main St` 与 `123 Main Street` 就算不一致。NAP 一致同时是 AI 实体识别（entity consistency）的基础。

**验证**（上线后顺手做，手机浏览器可用）：Rich Results Test（https://search.google.com/test/rich-results）+ https://validator.schema.org 各跑一次。

---

## 4. 内容 GEO 改造（优先级 4）

**做什么**：对已生成的模块文案做四个动作（FAQ、服务、价目模块收益最大）：

1. **问题式 H2/H3**：把版块小标题改成真实用户会问的问题。
2. **首段直答**：每个问题式标题下，头 2–3 句直接给出答案，然后再展开细节。
3. **事实密度**：写进具体数字、日期、专有名词；多写"X 是 Y"式可直接摘录的陈述句。**数字必须来自阶段 2 访谈或用户素材，绝不能编**——缺数字就去问用户（"人均消费大概多少？""一般多久能上门？"）。
4. **可引述自检**：假想 AI 要摘你的某一段去回答"XX 附近哪家川菜好"——这段单独摘出来是否自洽（有店名、有地点、有事实）？

**为什么**（两条依据）：
- GEO 奠基论文（Aggarwal et al., KDD 2024，https://arxiv.org/abs/2311.09735）实验证明：添加引用来源、引语、统计数据，可将内容在生成引擎回答中的可见度提升最高约 30–40%。
- Google AI 回答用 query fan-out（把问题拆成多个子查询并发检索）——精准回答一个具体子问题的段落，比面面俱到的官样文章更容易被选为支撑链接。

**改写示例**：

| | 改前 | 改后 |
|---|---|---|
| 小标题 | 我们的服务 | 搬一次家要多少钱？ |
| 首段 | 我们提供专业、贴心的搬家服务，客户满意是我们最大的追求。 | 温哥华市区两居室搬家一般 $400–$700：含 2 名搬运工、1 辆卡车，3 小时起。钢琴等大件另行报价，见下表。 |

（示例里的价格是虚构演示，实际必须用用户提供的真实数字。）

**双语站 hreflang**（仅适用"两种语言、两个页面"的站；https://developers.google.com/search/docs/specialty/international/localized-versions）：

三条硬性要求，错一条整组失效：
1. 每个语言版本的 `<head>` 里列出**包括自己在内**的全部语言版本（自指）；
2. 版本之间**双向互链**——A 指了 B，B 必须也指回 A；
3. 必须用**绝对 URL**。

另加 `x-default` 指定兜底页。语言码用 ISO 639-1（`zh`、`en`）；需区分简繁体时用 `zh-Hans` / `zh-Hant`（官方支持）。两页站的完整写法（**两个页面放同一组标签**）：

```html
<link rel="alternate" hreflang="zh" href="https://example.com/" />
<link rel="alternate" hreflang="en" href="https://example.com/en/" />
<link rel="alternate" hreflang="x-default" href="https://example.com/" />
```

**单页中英混排的站不用 hreflang**——它只用于"同一内容的不同语言版本页面"；混排单页只需 `<html lang="zh">` 标出主语言。

---

## 5. 性能三件事（优先级 5）

**为什么只有三件**：Core Web Vitals 现行指标为 LCP ≤ 2.5s、INP ≤ 200ms、CLS ≤ 0.1（INP 已于 2024-03 取代 FID）。静态单文件站没有框架和长 JS，INP 天然达标；剩余风险集中在图片与字体，三件事全覆盖且零成本。

1. **所有 `<img>` 写死 `width` / `height`**（防 CLS 布局跳动）：

```html
<img src="img/shuizhuyu.webp" width="800" height="600" alt="招牌水煮鱼" loading="lazy">
```

2. **首屏主图（hero）不要 lazy-load，并加 `fetchpriority="high"`**——它通常就是 LCP 元素，要抢跑；折叠线以下的图片才加 `loading="lazy"`：

```html
<img src="img/hero.webp" width="1200" height="800" alt="店面外观" fetchpriority="high">
```

3. **系统字体栈**（零下载、零闪动、原生支持中文；模板默认即此）：

```css
font-family: system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif;
```

附带原则：图片一律压成 WebP/AVIF 再部署；不引入 CSS/JS 框架、JS 减到最少——这同时满足"AI 爬虫不执行 JS"的约束（认知 #2）。

§1–§5 完成后：向用户一句话一项地汇报做了什么，报进度（第 5/8 步完成），进入 `06-deploy.md` 部署。

---

## 6. 上线后动作（阶段 6 部署成功后，引导用户手机完成）

以下都在手机浏览器完成。§6.1–§6.3 建议部署验证通过后立刻做；§6.4 本地生意必做。

### 6.1 跑分（约 1 分钟）

1. 手机浏览器打开 https://pagespeed.web.dev
2. 输入网站完整网址，点 **Analyze**。
3. 看 LCP / INP / CLS 三项是否达标；不达标回 §5 排查（九成是图片没压缩或 hero 被 lazy-load）。

### 6.2 Google Search Console 验证 + 提交 sitemap（约 3 分钟 + 一次重新部署）

为什么用 URL-prefix 而不是 Domain：Domain 方式要加 DNS TXT 记录，而免费子域（pages.dev / workers.dev）的 DNS 由 Cloudflare 管理，用户加不了；URL-prefix 支持 HTML meta 标签验证——静态单文件加一行就行，agent 可代加后重新部署。

1. 手机浏览器打开 https://search.google.com/search-console ，用 Google 账号登录。
2. 点 **Add property**，选 **URL prefix**，输入完整网址（如 `https://wangsichuan.pages.dev/`），点 **Continue**。
3. 验证方式选 **HTML tag**，复制那行 `<meta name="google-site-verification" ...>` 发给 agent。
4. agent 动作：把这行 meta 加进 `<head>`（title 附近即可）→ 重新部署。模式 A：直接部署；模式 B：生成加好 meta 的新文件，让用户按 `06-deploy.md` 路径 B 重新拖拽上传。
5. 部署完成后，回 GSC 页面点 **Verify**。
6. 验证通过后：左侧菜单 **Sitemaps**，输入 `sitemap.xml`，点 **Submit**。状态显示 Success 即可——收录本身仍需时间（见 §8）。

### 6.3 Bing Webmaster Tools：从 GSC 一键导入（约 1 分钟）

为什么值得做：认知 #3——ChatGPT 搜索引用与 Bing 前列结果 87% 重合；这一步同时打通 ChatGPT 与 Copilot 的可见性，是性价比最高的 GEO 动作。

1. 手机浏览器打开 https://www.bing.com/webmasters ，登录（Microsoft 或 Google 账号均可）。
2. 选 **Import**（从 Google Search Console 导入），用刚才验证 GSC 的 Google 账号完成 OAuth 授权。
3. 勾选站点，确认导入。站点验证与 sitemap 自动带入，无需重复操作。

### 6.4 本地生意：Google Business Profile + Bing Places（约 10 分钟）

GBP 免费，且"信息保持最新"被 Google 官方列为 AI features 最佳实践；本地排名三因素是 relevance / distance / prominence，资料完整度直接影响前两项。

1. 手机打开 https://business.google.com ，点 **Manage now**。
2. 名称 = **真实世界的店名**——禁止塞关键词或城市名（"老王川菜馆"可以，"老王川菜馆 温哥华最好吃 水煮鱼外卖"不行）。
3. 地址 / 服务区域精确填写；PO Box 不可；每个业务只建一个 profile。
4. 类别：用**最少数量**描述核心业务，别贪多。
5. 补齐营业时间、照片、简介；开业后坚持回复评论、保持信息最新。
6. **NAP 与网站页脚、JSON-LD 逐字一致**（§3 红线 3）。
7. 顺手做 Bing Places（https://www.bingplaces.com ）：支持从 GBP 同步，几分钟完成。

---

## 7. 可选项（明示，勿高估）

| 项 | 现状 | 结论（一行） |
|---|---|---|
| llms.txt | Google 官方确认不用（John Mueller 类比当年的 keywords meta tag）；日志研究显示主要 AI 爬虫几乎不请求；采用率约 5.9% | [存疑] 放了无害、成本≈0，但别指望效果，也别向用户包装成"AI 优化" |
| FAQPage markup | FAQ 富结果 2026-05-07 起完全停止在 Google Search 展示，2026-06 移除相关工具支持；仍是有效 schema.org 类型 | 富结果已死；**页面上可见的 Q&A 内容本身照写**（GEO 高价值），markup 加不加随意 |
| OG / X 卡片 | 不影响 Google 排名；对 AI 引用排序的影响 [存疑] | 只影响微信 / iMessage / 社交分享的预览观感——模板已含，无需额外工作 |

---

## 8. 预期管理：收尾怎么跟用户说

上线 ≠ 立刻能被搜到。收尾时主动说明，避免用户三天后来问"为什么 Google 搜不到我"。话术示例（用自己的话说，别照念）：

> "网站已经上线，任何人拿到链接都能打开。但 Google 从收录到出现在搜索结果，通常以周计；排名爬升以月计 [经验值]。这不是故障，是搜索引擎的工作节奏。能按的加速键我们刚才都按了：sitemap 已提交，Bing 已导入。"

再给用户三个"今天就能做"的动作（不用等收录，立刻产生可见性）：

1. **GSC 提交**（§6.2）——主动告诉 Google 你存在，而不是等它自己发现。
2. **本地生意：GBP 建档**（§6.4）——地图与本地曝光往往比网页排名来得快，也是 Google 官方点名的 AI 最佳实践。
3. **把网址用起来**：放进微信签名、GBP/Google 地图资料、Yelp 与行业目录。AI 引用的大头本来就在第三方源（ChatGPT 第一大引用源是 Wikipedia，Perplexity 与 Google AI Overviews 第一大源是 Reddit）——被更多可信的地方提及、且各处 NAP 一致，本身就是 GEO，勿押单一平台。
