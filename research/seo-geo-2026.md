# 小型网站 SEO + GEO/AEO 最佳实践研究报告（2025–2026 现状）

研究时间：2026-07。所有关键结论均已对照官方文档（Google Search Central、OpenAI、Anthropic、Perplexity）或具名研究核实；推测性内容标注 **[存疑]**，行业经验值标注 **[经验值]**。

**总纲（Google 官方立场，2026-05 发布的官方生成式 AI 优化指南）**：出现在 AI Overviews / AI Mode **没有任何额外要求**，"AEO/GEO 本质仍是 SEO"；官方明确点名**不需要** llms.txt、不需要特殊 AI markup、不需要把内容切块（https://developers.google.com/search/docs/appearance/ai-features ；https://developers.google.com/search/docs/fundamentals/ai-optimization-guide）。

---

## 一、On-Page SEO 基础（小型静态站）

**`<title>`**
- 每页唯一、描述性、简洁，避免关键词堆砌；常用模式 `核心服务/主题 – 品牌名`（https://developers.google.com/search/docs/appearance/title-link）。
- 长度无官方字符上限，按像素截断：桌面约 600px ≈ 英文 50–60 字符 [经验值]。中文建议 ≤ 30 个汉字 [经验值]。

**`<meta name="description">`**
- 不是排名因素；Google 经常改写 snippet（改写率约 62–70%），但写好仍可争取展示控制权。
- 每页唯一、事实性概括页面内容；英文约 120–158 字符 [经验值]。

**语义化 HTML**
- 每页一个 `<h1>`，标题层级不跳级；使用 `<header>/<nav>/<main>/<footer>` landmark 结构。
- **对 GEO 加倍重要**：主要 AI 爬虫全部只读原始 HTML、不执行 JavaScript（见第四节），语义结构就是它们眼里的全部信息架构。

**Open Graph + Twitter/X Cards**
- 规范：https://ogp.me 。最小集：`og:title`、`og:description`、`og:image`（1200×630）、`og:url`、`og:type`；双语站加 `og:locale`。X 卡片：`twitter:card="summary_large_image"`。
- 不影响 Google 排名；作用是控制社交/IM/聊天界面的链接预览卡片。

**Canonical**
- 每页自引用 `<link rel="canonical" href="绝对URL">`，统一 https/www/尾斜杠变体。

**Viewport / 移动端**
- `<meta name="viewport" content="width=device-width, initial-scale=1">`；Google 已全面移动优先索引。

**图片 alt**
- 描述性、贴合上下文、不堆砌关键词；文件名有意义。

**hreflang（zh/en 双语站）**（https://developers.google.com/search/docs/specialty/international/localized-versions）
- 格式：ISO 639-1 语言码 + 可选地区码；`zh-Hans`（简体）、`zh-Hant`（繁体）官方支持。
- 硬性规则：每个语言版本的 `<head>` 里列出**包括自己在内**的全部版本；必须**双向互链**；必须**绝对 URL**；加 `x-default` 指定兜底页。
- 双语两页站的完整写法（两页放同一组标签）：
```html
<link rel="alternate" hreflang="zh" href="https://example.com/" />
<link rel="alternate" hreflang="en" href="https://example.com/en/" />
<link rel="alternate" hreflang="x-default" href="https://example.com/" />
```
- 单页内中英混排的站无法用 hreflang——混排单页只需 `html lang` 标主语言 [实践建议]。

---

## 二、结构化数据（JSON-LD）

- Google 首选 JSON-LD 格式，放 `<head>` 或 `<body>` 均可。
- 硬性政策：结构化数据必须与页面**可见内容一致**。
- 验证工具：Rich Results Test（https://search.google.com/test/rich-results）+ https://validator.schema.org 。

**类型选择（小企业/个人站）**
- `LocalBusiness`：有实体位置/服务区域的业务首选；**用最具体子类型**——`Restaurant`、`LegalService`、`MedicalBusiness`（其下 `MedicalClinic`、`Dentist`）、`Store`、`ProfessionalService`、`RealEstateAgent` 等。Google 富结果要求：`name` + `address` 必填；推荐 `geo`、`url`、`telephone`、`openingHoursSpecification`、`priceRange`、`image`。
- `Organization`：无实体位置的线上业务；`logo`、`sameAs` 建立实体。
- `Person`：个人网站；价值在实体识别 + `sameAs` 关联社交账号。
- `FAQPage`：**重要现状**——2026-05-07 起 FAQ rich results 完全停止在 Google Search 展示；2026-06 移除相关工具支持。FAQPage 仍是有效 schema.org 类型、保留无害。**页面上可见的 Q&A 内容照写（GEO 高价值），FAQPage markup 可加但别指望富结果**。
- `Service`：Google 无对应富结果；可作为 LocalBusiness 的 `makesOffer`/`hasOfferCatalog` 内嵌。
- `BreadcrumbList`：仍支持；单页站不需要。

**LocalBusiness 完整可用示例**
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
（`name`/`address`/`telephone` 必须与 Google Business Profile 及页面可见文字逐字一致。）

---

## 三、GEO/AEO：2025–2026 实际状态

### 已验证有效

1. **Google AI Overviews / AI Mode = 常规 SEO**。资格条件仅为：页面被索引 + 有 snippet 展示资格。AI 回答用 RAG + "query fan-out"（把问题拆成多个子查询并发检索）→ **精准回答一个具体子问题的页面/段落更容易被选为支撑链接**。
2. **ChatGPT 可见性 ≈ Bing 可见性**。Seer Interactive 研究：87% 的 SearchGPT 引用与 Bing 前列结果重合 → **提交 Bing Webmaster Tools 是 GEO 的实际动作**。
3. **放行 AI search 爬虫**（官方文档确认）：OpenAI——屏蔽 `OAI-SearchBot` 的站点不会出现在 ChatGPT search 答案中；`GPTBot`（训练）与搜索收录**相互独立**（https://developers.openai.com/api/docs/bots）。Anthropic——`ClaudeBot`（训练）/`Claude-SearchBot`（搜索索引）/`Claude-User`（用户触发）三爬虫分立。Perplexity——`PerplexityBot` 负责搜索收录；`Perplexity-User`（用户触发）一般无视 robots.txt。**检查 CDN/WAF 是否默认拦截 AI bot 是常见故障点**（https://docs.perplexity.ai/guides/bots）。
4. **静态 HTML 是 GEO 硬优势**：Vercel/MERJ 对 5 亿+ 请求的分析——GPTBot、ClaudeBot、PerplexityBot 等主要 AI 爬虫**均不执行 JavaScript** → 客户端渲染内容对 AI 完全不可见；关键内容必须在初始 HTML 里（https://vercel.com/blog/the-rise-of-the-ai-crawler）。
5. **事实密度 + 标注来源 + 统计数据 + 可引述句**：GEO 奠基论文（Aggarwal et al., KDD 2024, https://arxiv.org/abs/2311.09735）实验证明：添加引用来源、引语、统计数据可将内容在生成引擎回答中的可见度提升最高约 30–40%。写法落点：具体数字、日期、专有名词、"X 是 Y" 式可直接摘录的陈述句。
6. **Q&A/答案先行结构**：H2/H3 用真实用户问题作标题，首段 2–3 句直接给答案再展开 [行业共识，方向与官方机制一致]。
7. **Google Business Profile 信息保持最新**被 Google 官方列为 AI features 最佳实践。
8. **AI 引用大头在第三方权威源**：ChatGPT 第一大引用源是 Wikipedia；Perplexity 与 Google AI Overviews 第一大源是 Reddit。对小企业含义：现实路径 = GBP/地图 + Yelp/行业目录 + 本地媒体 + 相关论坛讨论中被提及，且各处信息一致（entity consistency）。勿押单一平台。

### 存疑 / 未证实

- **llms.txt**：Google 官方确认不使用（John Mueller："类似当年的 keywords meta tag"）；OpenAI 官方指引只认 robots.txt；日志研究显示主要 AI 爬虫几乎不请求该文件；采用率约 5.9%。**结论：放一个无害且成本≈0，但作为 GEO 手段整体 [存疑]，定位为"可选、勿指望效果"。**
- "内容每 7–14 天更新否则 AI 引用衰减" [存疑]。
- FAQPage markup 提升 AI 引用 [存疑]。
- OG 标签影响 AI 引用排序 [存疑]（仅影响预览卡片外观）。

---

## 四、技术项

**sitemap.xml 最小正确示例**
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
- ≤500 页且内链完整的小站可以不需要 sitemap，但成本为零、建议照做。`<lastmod>` 只在内容真实变更时更新；`priority`/`changefreq` Google 忽略。

**robots.txt 最小正确示例**
```
User-agent: *
Allow: /

Sitemap: https://example.com/sitemap.xml
```
- 关键事实：**没有 robots.txt 或空规则 = 默认全部放行**。上面这个文件对所有 AI 爬虫都是放行的；只有另有 Disallow 规则时才需要为 AI bot 写显式例外。
- **AI 爬虫决策表**：

| 类别 | User-agent | 屏蔽后果 | GEO 建议 |
|---|---|---|---|
| AI 搜索收录 | `OAI-SearchBot`、`Claude-SearchBot`、`PerplexityBot`、`bingbot` | 从对应 AI 搜索答案中消失 | **必须放行** |
| 用户实时取回 | `ChatGPT-User`、`Claude-User`、`Perplexity-User` | 用户让 AI 打开你的页面时失败 | 放行 |
| 模型训练 | `GPTBot`、`ClaudeBot`、`Google-Extended`、`CCBot` | 内容不入训练集；**不影响** AI 搜索收录 | 业主自行取舍；想最大化 AI 提及则放行 |

- Google 特例：AI Overviews 由 **Googlebot** 控制（屏蔽=退出整个 Google 搜索）；`Google-Extended` 不影响 AI Overviews。
- 另检查托管层：Cloudflare 等 CDN/WAF 可能在 robots.txt 之外默认拦截 AI bot，需在防火墙/Bot 设置里放行。

**Core Web Vitals（现行指标集）**
- LCP ≤ 2.5s、INP ≤ 200ms、CLS ≤ 0.1（INP 已于 2024-03 取代 FID）。
- 静态站零成本优化清单：system font stack（`font-family: system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif`）或自托管字体 + `font-display: swap`；所有 `<img>` 写死 `width`/`height`（防 CLS）；首屏主图**不要** lazy-load 并加 `fetchpriority="high"`，折叠线以下图片 `loading="lazy"`；图片用 WebP/AVIF；不引框架、JS 减到最少（顺带满足 AI 爬虫无 JS 渲染的约束）。测试：https://pagespeed.web.dev 。

**Search Console + Bing Webmaster Tools（手机浏览器可行性）**
- GSC 网页版响应式，手机浏览器可完成添加资源、验证、提交 sitemap。验证路径：Domain property → DNS TXT；URL-prefix → HTML meta 标签。
- **Bing Webmaster Tools 支持从 GSC 一键导入**（OAuth 授权后自动完成站点验证并带入 sitemap）→ 先验证 GSC、再导入 Bing 是手机上最短路径；这一步同时打通 ChatGPT(Bing 索引) 与 Copilot 可见性。
- 可选：IndexNow（即时推送协议），小静态站非必需。

---

## 五、Local（本地业务）

**Google Business Profile（GBP）基础**
- 免费；名称必须是**真实世界名称**（禁止塞关键词或城市名）；地址/服务区域精确，PO Box 不可；每个业务只建一个 profile；类别"用最少数量描述核心业务"。
- 本地排名三因素：relevance、distance、prominence；官方改进建议=资料完整、准确营业时间、照片、回复评论。

**NAP 一致性（Name / Address / Phone）**
- 官网页脚（可爬取的 HTML 文本）、LocalBusiness JSON-LD、GBP、各目录（Yelp 等）中的名称、地址、电话**逐字一致**。
- NAP 一致性同时是 AI 实体识别（entity consistency）的基础。
- Bing Places for Business（https://www.bingplaces.com）支持从 GBP 同步。

---

### 给教程 skill 的优先级排序
1. 语义 HTML + title/description + canonical + viewport（一切的地基，AI 爬虫只看得见这层）。
2. sitemap.xml + 宽松 robots.txt + GSC 验证 → Bing 导入。
3. LocalBusiness/Organization JSON-LD + 页脚可见 NAP + GBP 建档并保持一致。
4. 内容改造：问题式 H2 + 首段直答 + 具体数字/日期/来源。
5. CWV 三件事：图片尺寸属性、hero 图不懒加载、系统字体。
6. 可选项（明示勿高估）：llms.txt [存疑]、FAQPage markup（富结果已死）、OG 卡片（只管分享观感）。
