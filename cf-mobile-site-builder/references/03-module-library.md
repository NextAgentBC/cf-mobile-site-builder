# 03 · 模块库 —— 模块 manifest · 行业配方 · 主题 tokens

> **什么时候读我**：阶段 4（模块化搭建网站）全程照本文件干活；阶段 7（用户聊天提修改）查第四部分的口语映射表。
> 渲染代码规范见 `04-build-standards.md`；JSON-LD 与 NAP 一致性见 `05-seo-geo.md`；表单等动态功能见 `07-dynamic-and-domain.md`。

## 使用说明（给 agent）

**搭建流程（阶段 4），按顺序做：**

1. **行业别名 → 配方**：拿访谈里用户对生意的口语说法（"我开火锅店的"），到第二部分查"别名"命中配方 key；未命中用第二部分末尾的兜底规则。
2. **取配方 → 给用户勾选**：把模块序列翻成人话，用选择题问（用户在手机上，打字不便）："默认给你这几屏：首屏、数字亮点、菜单、实拍图、评价、常见问题、行动号召、页脚——要去掉哪个？要加吗（可加：团队介绍、痛点、合作品牌）？"
3. **选主题**：报配方推荐的 2 个主题，各带一句 personality 帮用户想象；用户说"我要 X 色"就选气质最近的主题，只改 `--color-primary` 一族（见第三部分）。
4. **写文案 → 渲染**：配方的"文案方向"是写作指令不是成稿——一律用访谈答案里的真实事实现写；用户没给的信息才用第一部分默认文案兜底。然后按 `04-build-standards.md` 渲染成单文件 HTML（token 块 + 模块锚点 + 图槽占位）。
5. **图片**：用户有图就用（压缩要求见 04）；没图就放"带提示词的占位 div"（写法见第一部分开头），并把提示词念给用户——他可以照着拍、找图，或以后再补。

**修改流程（阶段 7）**：用户口语 → 查第四部分映射表 → 用 `<!-- module:xxx -->` 锚点定位 → 只改文案（content）或只改变量（token）→ 备份、预览、再部署（纪律见第四部分末尾）。

⚠️ 默认文案里的所有数字（"8 年""3,000+"）都是占位示意。发布前必须换成用户提供的真实数字，给不出就删掉该条——编数字比没数字更伤信任。

---

## 第一部分 · 模块 manifest（14 个）

**通用约定**（渲染细节以 04 为准）：
- 一个模块 = 一个 `<section>`，id 与 type 同名（`<section id="faq">`），页内链接写 `#faq`。
- 每个模块用锚点注释包裹——阶段 7 定位修改全靠它，**生成时绝不能省略**：

```html
<!-- module:hero start -->
<section id="hero"> … </section>
<!-- module:hero end -->
```

- 同类型出现多次时加序号：`<!-- module:gallery-2 start -->`，对应 `id="gallery-2"`（与 04 的锚点约定一致）。
- 字段带 `?` 为可选；`items[]` 为数组；variants 第一个是默认。
- **图槽规则**：所有 image 字段允许为空。空图不留白，渲染成带提示词的占位块，拿到真图后整块换成 `<img>`（宽高与 alt 要求见 04）：

```html
<div class="img-slot" data-image-prompt="暖光下的招牌牛油火锅特写，16:9">📷 待配图：暖光下的招牌牛油火锅特写</div>
```

### 1. hero · 首屏
每站必备第一屏——3 秒内说清"你是谁、能帮我什么、下一步干嘛"。
**variants**：`split`（默认，文字+配图上下/左右分栏）｜`centered`（居中大标题，无图或小图）｜`fullbleed`（整幅背景图压字，配深色遮罩）

| 字段 | 类型 | 说明 |
|---|---|---|
| badge? | text | 顶部小徽标，写可信事实（"本地开店 12 年"），不写口号 |
| headline | text | 主标题 ≤18 字，说结果不说形容词 |
| headlineAccent? | text | headline 中要用 `--color-accent` 高亮的词（须是 headline 子串） |
| subhead | text | 1–2 句：给谁、好在哪、多快 |
| image? | 图槽 16:9 | split/fullbleed 用 |
| imageAlt | text | 图片替代文本（SEO/无障碍，见 05） |
| cta | {label, href} | 主按钮；href 常见 `tel:`、`#contact`、地图链接 |
| secondaryCta? | {label, href} | 次按钮，通常页内锚点（"看价目"→`#menu-or-pricing`） |

默认文案：badge「街坊推荐 · 开了 8 年」｜headline「价格提前说清，做不好免费返工」（accent「免费返工」）｜subhead「今天联系，今天答复。就在你家附近。」｜cta「打电话咨询」`tel:（访谈后填真号）`｜secondaryCta「看看价目」`#menu-or-pricing`
锚点：`<!-- module:hero start -->` … `<!-- module:hero end -->`

### 2. stats · 数字亮点
hero 下第一排信任证据；数字必须来自访谈，宁可少一条不编一条。**variants**：`default`（3–4 项横排）

| 字段 | 类型 | 说明 |
|---|---|---|
| items[] | {value, label} | 3–4 条；value 是数字+单位（"8 年""4.9 分"），label ≤6 字 |

默认文案：8 年·经营年头｜3,000+·服务人次｜4.9 分·顾客评分｜30 分钟·响应速度
无图。锚点：`<!-- module:stats start -->` … `<!-- module:stats end -->`

### 3. logos · 信任条
合作品牌 / 资质认证 / 媒体报道横排；没有真实名单就不要用这个模块。**variants**：`default`

| 字段 | 类型 | 说明 |
|---|---|---|
| heading? | text | 一句引导（"服务过的客户"） |
| items[] | {label, image?} | 4–8 个；无图时渲染为灰色文字标 |

默认文案：heading「他们选择了我们」；items「品牌 A / 品牌 B / …」（纯占位，发布前换真名单或删模块）
锚点：`<!-- module:logos start -->` … `<!-- module:logos end -->`

### 4. features · 服务/亮点卡
核心服务或"为什么选我们"，3–6 张卡。需要"我们 vs 别家"对比时，用两张并排卡实现，不单设模块。
**variants**：`cards`（默认，图标卡片）｜`minimal`（细列表，作品集/极简风用）

| 字段 | 类型 | 说明 |
|---|---|---|
| heading | text | 区块标题 |
| subhead? | text | 一句补充 |
| items[] | {icon, title, body} | icon 用 1 个 emoji；title ≤8 字；body 1–2 句写具体做法，不堆形容词 |

默认文案：heading「我们能帮你做什么」；📋「价格透明」——所有项目明码标价，开工前确认，不中途加钱｜⏱「说到做到」——约几点就几点到，迟到主动打折｜💬「售后有人管」——完工 7 天内有问题，一条微信马上处理
锚点：`<!-- module:features start -->` … `<!-- module:features end -->`

### 5. problem · 痛点
说出访客正头疼的事，让他觉得"说的就是我"；landing 和上门服务类常用，紧跟 hero 或放 features 前。**variants**：`cards`

| 字段 | 类型 | 说明 |
|---|---|---|
| heading | text | 区块标题 |
| subhead? | text | 一句过渡 |
| items[] | {icon, title, body} | 3 条；写用户抱怨的原话感 |

默认文案：heading「这些麻烦你遇到过吗」；💸「报价像开盲盒」——问个价支支吾吾，干完活账单翻倍｜🐌「约了人迟迟不来」——说好上午到，等到天黑没人影｜😤「出了问题找不到人」——钱一收微信就不回了
锚点：`<!-- module:problem start -->` … `<!-- module:problem end -->`

### 6. steps · 流程
把"跟你合作会发生什么"讲成 3–4 步，降低下单心理门槛；渲染时自动编号。**variants**：`default`

| 字段 | 类型 | 说明 |
|---|---|---|
| heading | text | 区块标题 |
| subhead? | text | 一句补充 |
| items[] | {title, body} | 3–4 步；title 动词开头，body 一句说清这步谁做什么 |

默认文案：heading「三步搞定」；1「联系我们」打电话或加微信，一句话说清需求｜2「确认方案」当天给时间和价格，觉得合适再定｜3「上门服务」完成后当面验收，满意再付款
无图。锚点：`<!-- module:steps start -->` … `<!-- module:steps end -->`

### 7. gallery · 图库
菜品/作品/案例/环境实拍——"眼见为实"行业的核心模块。**variants**：`grid`（默认；手机单列或两列，见 04）

| 字段 | 类型 | 说明 |
|---|---|---|
| heading | text | 区块标题 |
| subhead? | text | 一句补充 |
| items[] | {image, caption, imagePrompt} | 默认 4 张 1:1；caption 一行说明（菜名/项目名） |

默认文案：heading「看看实拍」；4 个空图槽各带提示词占位（提示词从行业配方取）。
锚点：`<!-- module:gallery start -->` … `<!-- module:gallery end -->`；第二个图库用 `module:gallery-2`。

### 8. menu-or-pricing · 菜单/价目
餐厅菜单与服务价目表同构：名称 + 价格 + 一句说明。上门/大项目写「¥xx 起 + 免费现场报价」比藏价转化好。
**variants**：`list`（默认，分组清单，菜单/价目通用）｜`tiers`（三档套餐卡，课包/落地页用）

| 字段 | 类型 | 说明 |
|---|---|---|
| heading | text | 「招牌菜单」/「服务价目」 |
| subhead? | text | 补充（"价格含材料费"） |
| groups[] | {title?, items[]} | 仅 list：每组 3–8 条 |
| groups[].items[] | {name, price, note?} | price 写实价或起价（"¥68""¥200 起"）；note 一句话 |
| tiers[] | {name, price, period?, features[], featured?, cta?} | 仅 tiers：3 档，featured 标推荐档 |

默认文案：heading「价目一览」；基础服务 ¥100 起·按次结算｜标准服务 ¥300 起·含材料｜大项目 免费上门报价（占位，按访谈换真价）
锚点：`<!-- module:menu-or-pricing start -->` … `<!-- module:menu-or-pricing end -->`

### 9. testimonials · 顾客评价
真实顾客的话。只能用访谈里用户提供的真实评价，宁缺毋滥，**禁止编造**。**variants**：`default`

| 字段 | 类型 | 说明 |
|---|---|---|
| heading | text | 区块标题 |
| items[] | {quote, author, role?, image?} | 2–3 条；quote 保留口语感；author 可只写姓氏；image 为 1:1 头像图槽（可选） |

默认文案：heading「街坊怎么说」；「师傅来得比外卖还快，修完地面比来之前还干净。」——王女士 · 老小区住户（占位，发布前换真话或删模块）
锚点：`<!-- module:testimonials start -->` … `<!-- module:testimonials end -->`

### 10. team · 团队
医生/老师/技师/经纪人——"人"就是卖点的行业必备。**variants**：`cards`

| 字段 | 类型 | 说明 |
|---|---|---|
| heading | text | 区块标题 |
| subhead? | text | 一句补充 |
| items[] | {image, name, role, body} | 1–4 人；image 1:1；body 写资历数字与擅长，不写"经验丰富" |

默认文案：heading「认识我们的团队」；张师傅 · 店长 ·「入行 15 年，带过 20 个徒弟，最擅长老房子改造」（占位）
锚点：`<!-- module:team start -->` … `<!-- module:team end -->`

### 11. faq · 常见问题
把用户打电话前最想问的 4–6 个问题提前答掉；也是 GEO 富矿——AI 搜索爱引用问答（FAQPage markup 见 05）。**variants**：`default`

| 字段 | 类型 | 说明 |
|---|---|---|
| heading | text | 区块标题 |
| items[] | {q, a} | 4–6 条；q 用访客原话（"你们周末上班吗"）；a 首句直接给答案再补充 |

默认文案：heading「常见问题」；Q「怎么收费？」A「按项目一口价：上门看完现场就给书面报价，之后不加钱。」｜Q「周末营业吗？」A「营业。周六日 9:00–18:00，节假日请提前一天约。」
无图。锚点：`<!-- module:faq start -->` … `<!-- module:faq end -->`

### 12. contact · 联系方式
让人找得到你：电话/微信/地址/营业时间。
**variants**：`phone`（默认：电话+微信+时间卡片，纯静态零依赖）｜`form`（留言表单，需 Worker 接口或第三方服务，见 07）｜`map`（地址 + 通用地图链接按钮，实体店用；不内嵌 iframe——04 的零第三方原则）

| 字段 | 类型 | 说明 |
|---|---|---|
| heading | text | 「联系我们」 |
| phone | text | 展示文本与 `tel:` 链接都从这取 |
| wechat? | text | 微信号，配"长按复制"提示或二维码图槽 |
| address? | text | 与 footer、JSON-LD 逐字一致（NAP，见 05） |
| hours? | text | 「周一至周日 10:00–22:00」 |
| email? | text | mailto 链接 |
| formNote? | text | 仅 form：提交后的提示语 |
| mapUrl? | url | 仅 map：通用地图链接（用户在地图 App"分享→复制链接"里拿），渲染成"在地图中打开"按钮。用户坚持要内嵌 iframe 时，明示这违反 04 的零第三方/零 JS 原则再动手 |

默认文案：heading「联系我们」；电话/微信标「（待填）」——**部署前必须填真值或删该字段**。
锚点：`<!-- module:contact start -->` … `<!-- module:contact end -->`

### 13. cta · 行动号召
页面底部临门一脚；整页只推一个动作。**variants**：`banner`（默认：`--color-surface-inverse` 底 + `--color-ink-inverse` 字的反色条幅）

| 字段 | 类型 | 说明 |
|---|---|---|
| headline | text | 一句召唤，≤14 字 |
| subhead? | text | 降低门槛的一句（"打个电话，30 秒说清需求"） |
| cta | {label, href} | 与 hero 主按钮同一动作 |
| image? | 图槽 16:9 | 背景图，压深色遮罩保证文字对比 |
| imagePrompt? | text | 背景图提示词 |

默认文案：headline「现在联系，今天就能安排」｜subhead「打个电话，30 秒说清你的需求」｜cta「立即咨询」
锚点：`<!-- module:cta start -->` … `<!-- module:cta end -->`

### 14. footer · 页脚
每站必备收尾；NAP（名称/地址/电话）是本地 SEO 的锚，须与 JSON-LD 逐字一致（见 05）。**variants**：`default`

| 字段 | 类型 | 说明 |
|---|---|---|
| businessName | text | 与 JSON-LD `name` 逐字一致 |
| address? | text | 与 JSON-LD `address` 逐字一致 |
| phone? | text | 渲染为 `tel:` 链接 |
| email? | text | mailto |
| hours? | text | 营业时间一行 |
| links[]? | {label, href} | 页内导航（`#menu-or-pricing`、`#faq`…） |
| social[]? | {label, href} | 大众点评/小红书/抖音/Google Maps/Instagram 等主页链接 |

默认文案：businessName「（店名待填）」+ 版权行「© 2026 店名」（年份按当年生成）。
锚点：`<!-- module:footer start -->` … `<!-- module:footer end -->`

---

## 第二部分 · 行业配方（8 个）

**怎么用**：先查别名命中配方 → 模块序列给用户勾选增删 → "文案方向"指导你结合访谈答案现写 → 6 个配图提示词（hero 16:9 一张、gallery 1:1 四张、cta 16:9 一张）给用户当拍照参考或生图提示。骨架源自经过验证的 9-block 序列：hero→stats→features→gallery→steps→testimonials→menu-or-pricing→faq→cta（+footer），各行业在此基础上增删调序。

### restaurant · 餐饮
- **别名**：餐厅、饭店、火锅店、奶茶店、咖啡店、面馆、烧烤、日料、烘焙、蛋糕店、甜品店、酒吧、小吃店、快餐、私房菜、restaurant、cafe、coffee shop、bakery、milk tea、BBQ、bistro、food truck
- **模块序列（10）**：`hero(fullbleed)` → `stats` → `menu-or-pricing(list)` → `gallery` → `features` → `testimonials` → `faq` → `contact(map)` → `cta` → `footer`
- **文案方向**：hero 把招牌菜写进标题、badge 写年头或排队事实；stats 用开店年头/日均出餐/回头率/点评分；menu 只放招牌 6–10 道分 2–3 组标实价；gallery 菜品特写为主；features 写食材来源/现做现卖/环境包间 3 个事实；testimonials 引点评原话最好带菜名；faq 答营业时间/订座/停车/外卖；contact 放地址地图，cta 推到店。
- **配图提示词**：
  - hero 16:9：招牌菜近景特写，热气升腾，暖黄灯光，浅景深，色泽饱满有食欲
  - gallery 1:1 ×4：① 招牌菜俯拍，深色木桌，自然光 ② 第二道人气菜侧拍，酱汁光泽特写 ③ 店内用餐区，傍晚暖光，烟火气 ④ 制作过程抓拍（颠勺/拉花/炭火），动感
  - cta 16:9：满桌菜与举杯的手，聚餐热闹氛围，暖色调
- **推荐主题**：Warm（首选）｜Luxe（日料/私房菜等高客单）
- **CTA 建议**：到店优先——主按钮「导航到店」（地图链接）或「打电话订座」；奶茶咖啡类主推「看菜单」+ 到店指引。

### clinic · 诊所/健康
- **别名**：诊所、牙医、牙科、口腔、中医、针灸、推拿、理疗、康复、体检、心理咨询、宠物医院、dental、dentist、TCM、physio、chiropractor、clinic、counseling、vet
- **模块序列（11）**：`hero(split)` → `stats` → `features` → `steps` → `team` → `gallery` → `testimonials` → `faq` → `contact(phone)` → `cta` → `footer`
- **文案方向**：hero 写"解决什么问题+多快约上"（"牙疼当天看"）；stats 用执业年限/接诊人次/资质；features 列 3–5 个主打项目各配一句"适合谁"；steps 写预约→检查→方案报价→治疗；team 写医生执业年限与擅长方向；gallery 放环境与设备实拍建立安心感；testimonials 写就诊前后感受；faq 答费用/医保/疼不疼/要来几次；cta 推电话预约。
- **配图提示词**：
  - hero 16:9：明亮整洁的诊室或前台，自然光，浅青蓝色调，干净安心
  - gallery 1:1 ×4：① 诊疗设备近景，整洁专业 ② 医患交流侧影（不露正脸），温和光线 ③ 候诊区一角，绿植与阳光 ④ 器械消毒准备细节，严谨感
  - cta 16:9：柔光下的接待前台与迎接手势，安心感
- **推荐主题**：Clinic（首选）｜Fresh（儿科/宠物/心理等亲和方向）
- **CTA 建议**：电话预约优先（覆盖长辈人群）；在线预约表单等站点跑顺后按 07 增补。

### beauty · 美容美发
- **别名**：美容院、美发、理发店、发廊、美甲、美睫、纹绣、皮肤管理、spa、按摩、采耳、salon、barber、nails、lash、skincare、massage
- **模块序列（9）**：`hero(fullbleed)` → `stats` → `menu-or-pricing(list)` → `gallery` → `team` → `testimonials` → `faq` → `cta` → `footer`
- **文案方向**：hero 主打"变美的结果+放松的体验"；stats 用开店年头/服务人次/回头率；价目全透明打消"进店被宰"顾虑；gallery 放作品与前后对比；team 写技师从业年限与擅长风格；testimonials 强调服务细节；faq 明说"不强推办卡"是加分项；cta 推预约。
- **配图提示词**：
  - hero 16:9：店内主操作区，柔光，镜面与暖色灯带，精致氛围
  - gallery 1:1 ×4：① 发型/美甲/皮肤管理成果特写，干净背景 ② 第二件不同风格作品特写 ③ 操作过程手部近景，专注感 ④ 店内休息区或产品陈列，质感静物
  - cta 16:9：顾客完成项目后的镜中微笑或愉悦背影，柔光
- **推荐主题**：Luxe（首选）｜Fresh（日式清新/皮肤管理）
- **CTA 建议**：微信预约优先（沟通发型/项目习惯用图），电话次之；标注营业时段。

### trades · 上门服务/装修
- **别名**：装修、水电工、电工、木工、油漆、防水、搬家、保洁、家政、除虫、开锁、修锁、空调维修、家电维修、管道疏通、园艺、割草、擦窗、plumber、electrician、handyman、mover、cleaning、pest control、locksmith、HVAC、renovation、roofing、landscaping
- **模块序列（10）**：`hero(split)` → `stats` → `problem` → `features` → `steps` → `gallery` → `testimonials` → `faq` → `cta` → `footer`
- **文案方向**：hero 写响应速度+报价承诺（"30 分钟回电，上门 20 分钟出书面报价"——须真实）；stats 用从业年头/完工单数/返修率；problem 说中"怕乱加价、怕迟到、怕没售后"；features 列服务范围与保修承诺；steps 写电话→上门报价→干活→验收付款；gallery 放施工前后对比；faq 答怎么收费/保修多久/材料谁出；cta 推打电话。
- **配图提示词**：
  - hero 16:9：师傅工作场景（工具腰包/梯子/仪表），明亮真实，可信赖感
  - gallery 1:1 ×4：① 施工前后对比同角度分屏 ② 工具与材料整齐摆放 ③ 完工成果（新管线/刷好的墙/擦净的窗），清爽 ④ 门口与客户交接确认（不露正脸），真实感
  - cta 16:9：整洁完工的房间全景，阳光，安心感
- **推荐主题**：Fresh（首选）｜Bold-dark（工程/科技感团队）
- **CTA 建议**：**打电话**——急活用户不填表单；hero 与 cta 都放 `tel:` 大按钮并注明接听时段。

### education · 教培
- **别名**：教培、培训班、补习、辅导班、家教、网课、钢琴课、乐器、美术班、书法、编程课、机器人、雅思、托福、驾校、成人教育、tutor、tutoring、academy、music lessons、art class、coding class、test prep、driving school
- **模块序列（11）**：`hero(split)` → `stats` → `features` → `steps` → `team` → `gallery` → `testimonials` → `menu-or-pricing(tiers)` → `faq` → `cta` → `footer`
- **文案方向**：hero 写可验证的结果（提分/考级/就业数字须来自真实数据）；stats 用办学年头/学员数/成果率；features 按班型列课程各配"适合谁"；steps 写试听→定制计划→开课→阶段反馈；team 写老师学历教龄与带出的成绩；testimonials 用家长口吻；tiers 课包三档标推荐档；faq 答试听/退费/班型人数；cta 推免费试听。
- **配图提示词**：
  - hero 16:9：明亮教室上课场景（学员背影/侧影），专注氛围，自然光
  - gallery 1:1 ×4：① 课堂互动近景（举手/白板讲解） ② 学员作品或成绩单局部（隐去姓名） ③ 一对一辅导场景，温和光线 ④ 教室/自习环境全景，整洁明亮
  - cta 16:9：结课合影或颁证瞬间（面部虚化），温暖
- **推荐主题**：Fresh（首选，少儿）｜Editorial（成人/学术方向）
- **CTA 建议**：「预约免费试听」比「报名」门槛低一档；微信+电话双通道。

### realestate · 地产经纪
- **别名**：房产中介、地产经纪、买房、卖房、租房、置业顾问、豪宅、学区房、公寓、贷款经纪、realtor、real estate agent、property、broker、leasing、mortgage
- **模块序列（9）**：`hero(split)` → `stats` → `features` → `gallery` → `steps` → `testimonials` → `faq` → `cta` → `footer`
- **文案方向**：hero 写人名+深耕区域（"深耕浦东北岸 10 年"）；stats 用成交套数/服务家庭数/平均成交周期；features 分买/卖/租三项服务各一句承诺；gallery 放成交案例或在售房源，caption 写"XX 小区 · 已成交"；steps 写咨询→带看→谈价→过户陪办；testimonials 用客户成交故事；faq 答佣金/周期/贷款；cta 推微信咨询。
- **配图提示词**：
  - hero 16:9：经纪人职业形象照，微笑，商务休闲装，城市或小区背景虚化
  - gallery 1:1 ×4：① 在售房源客厅实拍，明亮通透 ② 小区外观或楼盘环境，蓝天 ③ 交钥匙手部特写，成交喜悦 ④ 陪同看房背影，专业感
  - cta 16:9：城市天际线或小区黄昏景，温暖有归属感
- **推荐主题**：Luxe（首选）｜Editorial（专业稳重路线）
- **CTA 建议**：微信为主（要发户型图/房源）、电话为辅；按钮写「加微信聊聊你的预算」。

### portfolio · 个人作品集
- **别名**：作品集、个人主页、个人网站、自由职业、摄影师、设计师、插画师、独立开发者、写手、博主、咨询顾问、freelancer、portfolio、photographer、designer、developer、illustrator、writer
- **模块序列（8）**：`hero(centered)` → `gallery` → `features(minimal)` → `steps` → `testimonials` → `menu-or-pricing(tiers，可选)` → `cta` → `footer`
- **文案方向**：hero 一句话定位，细分越窄越好记（"给餐饮品牌拍菜单的摄影师"）；gallery 只放最好的 4–8 件不贪多；features 用 minimal 列服务与报价区间；steps 写咨询→报价→交付→修改轮次；testimonials 引客户评价带项目名；tiers 可选放三档合作套餐；cta 写「聊聊你的项目」。
- **配图提示词**：
  - hero 16:9：代表作大图或工作台场景（相机/屏幕/画具），个人风格鲜明
  - gallery 1:1 ×4：四件代表作，统一色调、干净构图（具体内容按用户作品类型现写提示词）
  - cta 16:9：工作中的侧影或工作室一角，专注氛围
- **推荐主题**：Editorial（首选)｜Bold-dark（开发者/视觉系）
- **CTA 建议**：mailto 或微信，写清回复时限（"24 小时内回复"）；海外客户用 email 优先。

### landing · 单品/活动落地页
- **别名**：落地页、活动页、推广页、报名页、预售页、新品发布、快闪、团购、waitlist、landing page、launch、promo、event、sign-up page
- **模块序列（10）**：`hero(centered)` → `problem` → `features` → `stats` → `gallery` → `testimonials` → `menu-or-pricing(tiers)` → `faq` → `cta` → `footer`
- **文案方向**：整页只推一个动作；hero 给具体承诺+期限（优惠数字与截止日期必须真实）；problem 先戳痛点再引出方案；features 写 3 个卖点各配一个可感知的细节；stats 做社会证明（已报名人数/复购率）；gallery 放产品与使用场景；faq 消最后疑虑（能退吗/多久见效）；cta 与 hero 用同一按钮文案。
- **配图提示词**：
  - hero 16:9：主推产品/活动主视觉居中，纯色或渐变背景，高对比，聚焦
  - gallery 1:1 ×4：① 产品使用场景（真实手部交互） ② 产品细节特写，质感 ③ 活动现场或用户体验瞬间，热度感 ④ 包装/权益一览平铺图，整齐
  - cta 16:9：产品+行动暗示（伸手拿取/点击瞬间），高对比背景
- **推荐主题**：Bold-dark（首选，发布会感）｜Warm（市集/亲子活动）
- **CTA 建议**：全页唯一动作；按钮文案 = 动词+利益（"0 元占名额"），在 hero/中段/页底出现 ≥3 次。

**兜底规则（别名未命中时）**：按性质就近借骨架——到店吃喝→restaurant；上门干活→trades；专业咨询（法律/会计/保险）→clinic 骨架，把"就诊"换成"咨询"；卖课卖知识→education；靠个人作品接活→portfolio；只推一件事→landing。都不像就用本部分开头的通用 9-block 骨架自行裁剪，主题任选。

---

## 第三部分 · 主题库（6 套 token）

一套主题 = 12 色 + 字体对 + 3 个圆角值。**换主题 = 只换 `:root` 里颜色/字体/圆角的值，HTML 一个字不动**（04 保证组件零硬编码颜色）。注意：`--layout-*` 四个布局变量**不属于主题**——换主题时保持原值不动，删掉它们会让手机端间距塌陷。全部 6 套按"正文对背景对比度 ≥4.5:1（WCAG AA）"选值；用户要自定义颜色时，保住 ink/paper 这对不动、只动 primary 一族最安全。

**paper 与 surface 必须拉开档次。** 卡片底色不是纯白——纯白卡片会让六套主题看起来一模一样（只有按钮变色）。规则：paper 比纯白深一档并带本主题色系的微染，surface 保留最亮但同样带一点色，两者相差 3–6% 明度，卡片才"浮"在页面上。下表已按这条重算；自定义配色时照办。更进一步的质感（玻璃面、受光边、颗粒、染色投影）见 `09-motion-and-material.md`。

**两个标准字体栈**（系统字体，零下载、中文兼容）：
- `SANS`：`system-ui, -apple-system, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif`
- `SERIF`：`Georgia, "Times New Roman", "Songti SC", "STSong", "SimSun", serif`（安卓无宋体时自动回退系统黑体，可接受）

| 主题 | personality | 适用行业 | 字体 body/heading | radius card/control/pill |
|---|---|---|---|---|
| **Warm** 暖食光 | 热气腾腾、亲切、有食欲——傍晚亮灯的小馆子 | 餐饮、烘焙、市集活动 | SANS / SANS | 16px / 10px / 999px |
| **Clinic** 净蓝 | 干净、专业、令人安心——一间明亮的诊室 | 诊所、健康、法律、财税 | SANS / SANS | 14px / 8px / 999px |
| **Editorial** 墨衬线 | 安静、书卷气、有品位——一本好杂志 | 作品集、教育、咨询顾问 | SERIF / SERIF | 4px / 4px / 999px |
| **Bold-dark** 暗夜 | 醒目、现代、科技感——发布会现场 | 落地页、开发者、工程团队 | SANS / SANS | 12px / 8px / 999px |
| **Fresh** 草木 | 清爽、勤快、值得托付——晾干的床单味道 | 家政保洁、教培、生活服务 | SANS / SANS | 16px / 10px / 999px |
| **Luxe** 鎏金墨 | 克制的贵气——黑金名片压凹烫金 | 美容、高端餐饮、地产 | SANS / SERIF | 6px / 4px / 999px |

**12 色 token 值**（列 = 主题；Bold-dark 是暗底主题，paper/ink 整体反转）：

| token | Warm | Clinic | Editorial | Bold-dark | Fresh | Luxe |
|---|---|---|---|---|---|---|
| ink（正文） | `#2B1D16` | `#142A33` | `#1C1B18` | `#F2F5F9` | `#20291F` | `#191714` |
| muted（次要字） | `#6B5A4E` | `#4A626D` | `#5D584C` | `#9AA6B5` | `#556052` | `#5F594C` |
| paper（页面底） | `#FBF1E4` | `#ECF4F8` | `#F4F1E8` | `#0B0F15` | `#ECF5EA` | `#F3EEE3` |
| surface（卡片底） | `#FFFBF5` | `#FAFDFE` | `#FDFBF5` | `#1B2430` | `#F9FDF8` | `#FCFAF4` |
| line（边框） | `#EADFD3` | `#DCE7EB` | `#E7E3D8` | `#2A3240` | `#E0EADC` | `#E8E2D3` |
| primary（主按钮底） | `#C2410C` | `#0E7490` | `#1C1B18` | `#5B9BFF` | `#2F7D46` | `#1E1A15` |
| accent（强调字） | `#B45309` | `#0F766E` | `#8C2F1B` | `#6FE0B8` | `#B45309` | `#8A6B24` |
| highlight（浅高亮底） | `#FFEDD5` | `#DFF2F7` | `#F3EFE3` | `#1B2536` | `#E4F5E7` | `#F4ECD9` |
| link（链接） | `#9A3412` | `#0B5C74` | `#7A2917` | `#8FBAFF` | `#1F6B38` | `#6E551D` |
| surfaceInverse（反色块底） | `#241611` | `#0F2B34` | `#1C1B18` | `#F2F5F9` | `#17301F` | `#14110D` |
| inkInverse（反色块字） | `#FFF6EC` | `#EFF8FB` | `#F4F1E9` | `#12161C` | `#EFF8F0` | `#F1E9D6` |
| onPrimary（按钮字） | `#FFFFFF` | `#FFFFFF` | `#FBFAF6` | `#0A1220` | `#FFFFFF` | `#F5EFE1` |

**CSS 变量块标准写法**（与 04 约定一致：颜色 `--color-*`、字体 `--font-*`、圆角 `--radius-*`、布局 `--layout-*`；驼峰 token 落地为 kebab-case。以 Warm 为例；换主题时替换颜色/字体/圆角的值，`--layout-*` 保持不动）：

```css
:root {
  --color-ink: #2B1D16;
  --color-muted: #6B5A4E;
  --color-paper: #FBF1E4;
  --color-surface: #FFFBF5;
  --color-line: #EADFD3;
  --color-primary: #C2410C;
  --color-accent: #B45309;
  --color-highlight: #FFEDD5;
  --color-link: #9A3412;
  --color-surface-inverse: #241611;
  --color-ink-inverse: #FFF6EC;
  --color-on-primary: #FFFFFF;
  --font-body: system-ui, -apple-system, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
  --font-heading: var(--font-body);
  --radius-card: 16px;
  --radius-control: 10px;
  --radius-pill: 999px;
  /* 布局变量：与主题无关，换主题保持不动（默认值同 04/模板） */
  --layout-content-max-width: 1080px;
  --layout-section-gap: 44px;   /* ≥720px 断点处覆盖为 64px */
  --layout-card-padding: 24px;
  --layout-hero-min-height: 560px;
}
```

用法提醒：反色三件套（surfaceInverse/inkInverse/onPrimary）专供暗色 hero、cta 条幅和主按钮——有了它们，浅色主题里也能放深色区块而不用硬编码颜色；Editorial 与 Luxe 的 `--font-heading` 换成 SERIF 栈，其余主题 heading 复用 body 栈。

---

## 第四部分 · 聊天修改映射表（阶段 7）

用户不会说"请修改 hero 模块的 primary token"，他说"换个红色的"。下表把口语翻成操作。定位一律靠锚点注释 `<!-- module:xxx start/end -->`；同类多实例看 `-2` 序号，或按用户描述的内容全文检索。

| 用户说（中/英例句） | 操作 | 定位方式 | 改动范围 |
|---|---|---|---|
| 「换个红色的」/ "make it red" | 改 `--color-primary`，并把 accent/link/highlight 调成同色系深浅 | `:root` token 块 | 只动 token，不碰 HTML |
| 「换个风格」「太土了」/ "try another look" | 列 6 主题名+personality 让用户挑 → 替换 `:root` 中颜色/字体/圆角的值（**保留 `--layout-*` 四个布局变量**） | `:root` token 块 | 颜色/字体/圆角 token |
| 「加个团队介绍」/ "add a team section" | 按第一部分 manifest 插入 team 模块 | 默认插在 `<!-- module:features end -->` 之后（after:features），用户另指位置除外 | 新增一个锚点块 |
| 「把 FAQ 删了」/ "remove the FAQ" | 整段删除 | `<!-- module:faq start -->` 到 `end` | 一个模块 |
| 「太挤了」「空一点」/ "too cramped" | 调大 section 上下间距与卡片内边距 | 04 模板的 section padding（若定义了间距变量则改变量） | CSS，全局生效 |
| 「换张图」/ "swap that photo" | 找最近对话在聊的模块，改其 image；用户没给图就更新占位提示词 | 对应锚点内的 `<img>` 或 `.img-slot` | 单个图槽 |
| 「这句话改成……」/ "change that line to…" | 按用户引用的原句全文检索 | 命中文本所在锚点块 | 单处文本 |
| 「电话号码错了」/ "wrong phone number" | 全站替换所有出现处 | hero cta、contact、footer、JSON-LD `telephone` 一次改齐（NAP 一致性，见 05） | 多处、同一个值 |
| 「改成英文」「加英文版」/ "make it English" | 整站 i18n：逐模块翻译文案 → 改 `<html lang>`、title/description、JSON-LD；要双语就复制出 en.html 再译，两版互挂链接 | 全站所有锚点块 | 大改——先跟用户确认单语替换还是双语并存 |
| 「字太小」「标题太大」/ "text is too small" | 调字号 | 04 模板的 heading/body 字号（clamp 值） | CSS |
| 「把评价挪上面去」/ "move reviews up" | 剪切整段锚点块，粘贴到目标位置（如 before:menu-or-pricing） | testimonials 整块 + 目标模块锚点 | 只动顺序不动内容 |
| 「换成黑底」「要暗色的」/ "dark mode" | 换 Bold-dark 主题；用户想保配色就把 paper/ink、surface 一族反转 | `:root` token 块 | token |
| 「按钮改成'立即预约'」/ "change the button text" | 改 cta.label；先问清"只改这一处，还是首屏和底部一起改？" | 相关锚点内的 `<a>` 文本 | 1–N 处文本 |
| 「加个地图」/ "add a map" | contact 换 map variant 或补 mapUrl 字段（通用地图链接让用户从地图 App"分享→复制链接"拿来，渲染成按钮；不内嵌 iframe） | `<!-- module:contact start/end -->` 块 | 单模块 |
| 「把微信号放上去」/ "add my WeChat" | contact/footer 补 wechat 字段，可加二维码图槽 | contact、footer 锚点 | 1–2 处 |

**修改纪律（每次改动都遵守）**：
1. **一次只改一处**：用户一口气提三个想法也逐条来——改一条、确认一条，手机上核对差异不方便，混着改容易返工。
2. **改前备份**：模式 A 复制一份（`cp index.html index.bak.html`）或 git commit；模式 B 提醒用户留住上一版文件。随时可回滚。
3. **改完先预览再部署**：把改动后的效果给用户看（预览 URL，或直接贴改动前后的那段文案），点头了才走 `06-deploy.md` 重新部署。
4. **动了 NAP 就查三处**：店名/地址/电话任何一个字变了，footer、contact、JSON-LD 必须同步（见 05），漏一处本地 SEO 就打架。
5. **增删模块后查死链**：footer 的 links、hero 的 secondaryCta 这些 `#xxx` 页内锚点，是否还指向存在的模块。
