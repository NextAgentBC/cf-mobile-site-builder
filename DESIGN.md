# DESIGN.md — cf-mobile-site-builder 设计规格

> 设计者：Claude（2026-07-11，受 Yao 授权自主完成）
> 本文档是整套 skill 的单一设计来源。所有内容文件由 writer subagents 依此撰写。
> 事实依据：`research/cloudflare-2026.md`、`research/seo-geo-2026.md`、`research/homestead-analysis.md`（写作时必须引用其中已验证的数字与命令，禁止凭记忆编造）。

---

## 1. 产品定义

**一句话**：一套让任何 AI agent（Claude、DeepSeek、GPT 等，只要能读 markdown）变身"手机建站顾问"的 skill——引导只有手机的普通用户，从注册 Cloudflare 免费账户开始，通过需求访谈选架构、用模块积木拼网站、内建 SEO/GEO，最终部署到免费子域上线；域名放最后。

**目标用户（skill 的最终服务对象）**：
- 小生意主/个人（餐厅、诊所、家政、教练、作品集…），不懂代码
- 手里可能只有一部手机
- 预算 $0（任何要花钱/绑卡的点必须提前明示）

**运行环境两种模式（skill 必须都支持）**：
- **模式 A（agent 有 shell）**：如 Claude Code / Cowork / 任何带沙箱的 agent。agent 生成文件并用 wrangler 部署，用户只在手机上做注册、创建 API token、验收。
- **模式 B（agent 无执行能力）**：如网页版 DeepSeek/ChatGPT 纯聊天。agent 生成完整代码，用户复制/下载后在手机浏览器 dashboard 拖拽上传或粘贴到在线编辑器。

**设计哲学（源自 homestead，静态优先简化）**：
1. 结构与皮肤分离：页面 = 有序模块列表；主题 = CSS 变量 token 块。
2. 单一 manifest：模块目录一处定义，生成、修改、审校都从它出发。
3. 免费优先：默认方案全程 $0；R2（要绑卡）和域名（要花钱）是明确标注的可选项。
4. 静态优先：能静态就静态（AI 爬虫不执行 JS，静态同时是 GEO 优势 + 免费额度最稳架构）；动态功能按需增量添加。
5. 一次一步：每次只问一组问题（≤4 个），每阶段结束报进度（第 x/8 步），先确认再动手。

---

## 2. 交付物结构（文件清单与分工）

```
cf-mobile-site-builder/                  ← 项目根（NextAgent/products 产品线内）
├── README.md                            ← W6：项目说明（是什么/怎么安装/怎么用/给谁用）
├── DESIGN.md                            ← 本文件（已完成）
├── research/                            ← 已完成（3 份调研存档）
├── examples/                            ← 示例项目（skill 产出标准的活样例）
│   ├── nextagent-portfolio/             ← 双语单文件静态站（模块锚点 + token 主题 + SEO）
│   └── nextagent-portfolio-contact-worker/ ← D1 联系表单接口
├── cf-mobile-site-builder/              ← skill 本体（打包对象）
│   ├── SKILL.md                         ← W1：主控流程（<450 行）
│   ├── references/
│   │   ├── 01-signup-and-token.md       ← W2：注册账号 + 验证邮箱 + API token + Account ID（全手机路径）
│   │   ├── 02-intake-architecture.md    ← W3：需求访谈问卷 + 架构决策树 + 免费额度速查表
│   │   ├── 03-module-library.md         ← W4：模块积木 manifest + 行业配方 + 主题 token 库
│   │   ├── 04-build-standards.md        ← W5：代码生成规范（单文件、CSS 变量、性能、可访问性）
│   │   ├── 05-seo-geo.md                ← W6：SEO + GEO 执行清单与代码片段
│   │   ├── 06-deploy.md                 ← W2：三条部署路径 + 部署后验证 + 排错
│   │   ├── 07-dynamic-and-domain.md     ← W3：动态功能（表单/D1/KV/R2）+ 域名（最后一步）
│   │   ├── 08-orders-admin.md           ← W3：自营下单 + 受保护订单后台
│   │   └── 09-motion-and-material.md   ← W5：质感与动效（玻璃 token / 动效三档 / 帧率预算 / 踩坑）
│   └── assets/
│       └── template-single-page.html    ← W5：完整单文件起始模板（token + 9 模块骨架 + SEO 占位）
└── cf-mobile-site-builder.skill         ← 打包产物（整合阶段生成）
```

---

## 3. 交互流程设计（8 阶段 · SKILL.md 的骨架）

SKILL.md 是「导航器」：判断用户处于哪个阶段 → 按需读对应 reference → 执行 → 报进度。用户可以从任何阶段进入（比如已有账号的直接跳阶段 2）。

### 阶段 0 · 开场三问（不读任何 reference）
目的：确定模式与起点。一次问完三件事：
1. 你有 Cloudflare 账号吗？（没有→阶段 1；有→阶段 2）
2. 你现在用什么设备？（手机/电脑——只影响措辞，全流程手机可完成）
3. （agent 自检，不问用户）我能执行命令吗？→ 决定模式 A/B。
输出：一句话方案预告 +「我们分 8 步走，随时可以停」。

### 阶段 1 · 注册 Cloudflare（读 01）
手机浏览器 dash.cloudflare.com/sign-up，email+密码，免费无卡无手机号。
**关键动作：立刻点验证邮件**（不验证 = 不能部署 Worker，error 10034；也不能买域名）。
成功标准：能登录 dashboard 且邮箱已验证。

### 阶段 2 · 需求访谈（读 02 的问卷部分）
两轮，每轮 ≤4 问：
- 第一轮（定行业与目的）：做什么生意/内容？网站给谁看？最希望访客做什么（打电话/预约/下单/看作品）？中文、英文还是双语？
- 第二轮（定功能，据第一轮追问）：要不要联系表单？要不要在线预约/留言（=要数据库）？图片多不多（图库/菜单）？有没有现成素材（logo、照片、文字）？
产出：一张「需求卡」复述给用户确认。

### 阶段 3 · 架构决策（读 02 的决策树部分）
决策树（从简到繁，宁简勿繁）：
- 纯展示（介绍/作品集/菜单/落地页）→ **静态单文件**。模式 A → Workers Static Assets（`wrangler deploy --assets`）；模式 B → Pages 拖拽 zip（唯一纯 dashboard 静态路径）。
- +联系表单 → 静态 + 一个 Worker 接口（或 Pages Functions）+ Turnstile 免费防垃圾；模式 B 备选：mailto / 第三方表单服务。
- +数据（预约、留言板、后台看数据）→ Worker + D1（注意 `--remote`）。
- +大量文件/大图/视频 → 先压缩 WebP；超 25MiB 才考虑 R2（**明示要绑卡**，Apple/Google Pay 可）。
- 缓存/计数 → KV（**明示写入只有 1,000/天**，计数器慎用）。
向用户输出「方案卡」：架构图（文字版）+ 用到的免费额度 + 为什么够用 + 花钱项（若有）。确认后才动工。

### 阶段 4 · 模块化搭建（读 03 + 04）
1. 按行业从 03 取「行业配方」（9 模块骨架 + 预填文案方向 + 配图提示词），没有对口行业就用别名映射或通用配方。
2. 列模块清单给用户勾选增删（"默认给你：首屏、亮点、服务、图库、流程、评价、价目、FAQ、行动号召——要去掉或加吗？"）。
3. 从 03 选主题（按行业推荐 2-3 个 token 主题让用户挑，或按用户喜好定制颜色）。
4. 按 04 规范生成代码：单文件 HTML、CSS 变量 token 块、模块用 `<!-- module:xxx -->` 注释包裹（后续聊天改版的定位锚点）、图槽用带提示词的占位。
5. 逐屏给用户过一遍文案（手机上看长文不便，分模块贴关键文案确认）。
模式 A 可先本地起预览或直接部署 preview；模式 B 生成完整文件供复制。

### 阶段 5 · SEO + GEO（读 05）
按优先级执行（不问用户，直接做好，做完汇报）：
1. 语义 HTML + title/description + canonical + viewport（生成时已含，此处校验）
2. sitemap.xml + robots.txt（默认全放行 = AI 爬虫友好）
3. JSON-LD（LocalBusiness 最具体子类型 / Organization / Person）+ 页脚可见 NAP
4. 内容改造：问题式小标题 + 首段直答 + 具体数字
5. 性能三件事：图片宽高、hero 不懒加载、系统字体
可选项明示勿高估：llms.txt、FAQPage markup。
上线后动作（引导用户手机完成）：GSC 验证 → Bing 一键导入；本地生意 → GBP 建档 + NAP 逐字一致。

### 阶段 6 · 部署上线（读 06）
- **路径 A（模式 A 首选）**：用户手机建 API token（给精确路径与模板名）→ 安全提醒（只显示一次、别发群里、用完可删）→ agent 设 `CLOUDFLARE_API_TOKEN`/`CLOUDFLARE_ACCOUNT_ID` → `npx wrangler deploy`。
- **路径 B（模式 B 首选）**：agent 打包/给出 zip → 用户手机 dashboard 拖拽上传（Workers & Pages > Create > 上传 zip，≤1,000 files；带 functions 的项目不能走此路径）。
- **路径 C（进阶可选）**：GitHub 仓库 + git 集成自动部署。
部署后验证清单：打开 xxx.pages.dev / xxx.workers.dev、手机真机检查、pagespeed.web.dev 跑分、分享卡片预览。
成功标准：用户在自己手机上打开了自己的网站。**这是庆祝时刻，要说恭喜。**

### 阶段 7 · 验收与聊天式迭代（读 06 的迭代部分 + 03）
- 邀请用户提修改（"想改哪儿？直接说：换个颜色 / 加个团队介绍 / 改这句话"）。
- agent 把口语映射到模块操作（改 token / 改模块 content / 增删模块——靠 `<!-- module:xxx -->` 锚点定位），改完重新部署。
- 每次改动前留旧版本（文件副本或 git），可回滚。

### 阶段 8 · 域名（最后，可选，读 07）
- 默认答案："免费子域够用了，先跑起来。" 什么时候才值得买：要印在名片/门店上、要投广告、要邮箱。
- 买：Registrar at-cost（.com ≈ $10.44/年）——需已验证邮箱 + 电话号码，强制 CF nameservers。
- 已有域名：Pages 可 CNAME 子域（域名不必搬进 CF）；Workers 自定义域必须整域接入 CF zone。
- 坑：绕过面板手动 CNAME → 522。
- 可选加餐：Email Routing 免费做 hello@自己域名 的转发。

---

## 4. 模块库设计（03 的规格）

**14 个模块**（homestead 15 块去掉 comparison 并入 features variant，加回按 static 场景实用性调整；W4 依 homestead manifest 定字段）：
`hero`（split/centered/fullbleed）、`stats`、`logos`、`features`（cards/minimal）、`problem`、`steps`、`gallery`、`menu-or-pricing`（餐厅菜单与价目表同构）、`testimonials`、`team`、`faq`、`contact`（表单/电话/地图三 variant）、`cta`、`footer`（含 NAP + 社交链接，SEO 必备）。
每模块定义：`type / 中文名 / 适用场景 / variants / fields / 默认文案（中文）/ 配图槽（imagePrompt 占位）/ HTML 注释锚点写法`。

**行业配方 ≥8 个**：restaurant（餐厅）、clinic（诊所/牙医）、beauty（美容美发）、trades（装修/水电/清洁等家政统称）、education（教培）、realestate（地产经纪）、portfolio（个人作品集/自由职业）、landing（单品/活动落地页）。每配方 = 9±2 模块序列 + 每模块文案方向 + 6 个配图提示词 + 推荐主题 2 个。
**别名映射表**：口语词 → 配方 key（火锅店/奶茶店→restaurant；牙医/中医/理疗→clinic；水管工/搬家/除虫→trades…）。

**主题 ≥6 套**（每套 = 12 色 token + 字体对 + 圆角 + personality 一句话 + 适用行业）：
参考 homestead 的 token 结构：`ink/muted/paper/surface/line/primary/accent/highlight/link + surfaceInverse/inkInverse/onPrimary`。
建议主题：Warm（餐饮暖色）、Clinic（医疗青蓝）、Editorial（衬线杂志风）、Bold-dark（暗色科技）、Fresh（清新生活服务）、Luxe（高端金黑）。字体用系统栈为主（性能+中文兼容），可选 1 套自托管场景说明。

---

## 5. 写作规范（所有 writer 必须遵守)

1. **语言**：中文为主，命令/代码/产品名/URL 保持英文。skill 面向的最终用户可能说中文或英文——SKILL.md 开头注明"用用户的语言交流"。
2. **Agent 无关性**：正文不出现 Claude/Cowork 专有工具名。用「若你能执行命令（模式 A）…若你只能对话（模式 B）…」的写法。
3. **事实纪律**：所有数字（额度/价格/限制）、命令、dashboard 路径必须出自 research/ 三份文件；research 里标 [未验证]/[存疑] 的，写作时保留标注或改写为"以官方页面实时显示为准"。禁止新增未经调研的事实。
4. **语气**：对 agent 下达指令用祈使句 + 解释为什么（skill-creator 原则：解释 why 优于堆 MUST）；涉及给最终用户的话术，给示例但注明"用自己的话说，别照念"。
5. **手机同理心**：所有让用户操作 dashboard 的步骤，按钮名用**粗体英文原文**（dashboard 未必有中文），一步一行，预告"这一步大约 1 分钟"。用户打字不便：多给选择题少给开放题。
6. **安全**：API token 环节必须包含——权限最小化（选模板/收窄账户）、只显示一次、不要求用户发到不可信渠道、用完可 roll/删除。绝不索要账户密码。
7. **格式**：reference 文件可用表格/列表/代码块；每个 reference 开头 3 行内说明"什么时候读我"；文件间互相引用用相对路径。
8. **长度**：SKILL.md < 450 行；每个 reference 200-400 行；宁可删水词不可删事实。

---

## 6. SKILL.md frontmatter（W1 直接采用）

```yaml
---
name: cf-mobile-site-builder
description: >-
  Cloudflare 手机建站全流程向导：引导没有电脑、不懂代码的用户注册 Cloudflare 免费账户，
  通过需求访谈选择架构（静态站用 Pages/Workers Static Assets，表单和动态功能用 Workers，
  数据库用 D1，大文件用 R2），以模块化板块积木 + 行业模板 + 主题 tokens 生成网站，
  内建 SEO/GEO（AI 搜索）优化，用免费 pages.dev / workers.dev 子域上线，自定义域名放最后。
  Use this skill whenever the user wants to 建站、做网站、做官网、搭网页、上线网站、
  做落地页/landing page、个人主页、公司网站、餐厅/诊所/店铺网页，或提到 Cloudflare
  Pages/Workers/D1/R2 部署 — even if they never mention Cloudflare, and even if they
  only have a phone. Also trigger on "build/deploy/launch a website" requests.
---
```

## 7. 验收标准（整合与验证阶段用）

- [ ] 8 阶段在 SKILL.md 完整可导航，每阶段有：目的、读哪个 reference、成功标准
- [ ] 模式 A/B 在每个动手环节都有对应路径
- [ ] 关键数字抽查与 research/ 一致（100k req/day、KV 写 1k/day、D1 写 100k rows/day、25MiB、1000 files 拖拽、token 模板名、wrangler 命令、error 10034、.com ≈ $10.44）
- [ ] template-single-page.html 用浏览器/解析器校验：合法 HTML、含 token 块、14 模块中 ≥9 个示例、JSON-LD、canonical、viewport、模块锚点注释
- [ ] 文件间引用路径全部存在
- [ ] 打包 .skill 后目录结构正确（SKILL.md 在包根）
- [ ] 模拟场景走查：「我开了家火锅店，只有手机，想要个网站」能从阶段 0 走到阶段 8 不卡壳
