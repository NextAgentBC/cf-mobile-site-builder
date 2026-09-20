# cf-mobile-site-builder — 手机建站顾问 Skill

一套让任何 AI agent（Claude、DeepSeek、GPT……只要能读 markdown）变身"手机建站顾问"的 skill：引导只有一部手机、不懂代码、预算 $0 的用户，从注册 Cloudflare 免费账户开始，经需求访谈选架构、用模块积木拼出网站、内建 SEO/GEO 优化，部署到免费子域上线——域名放到最后再谈。

**一句话使用场景**：小生意主对 AI 说"我开了家火锅店，只有手机，想要个网站"，agent 带着 TA 走完 8 个阶段，最后用户在自己手机上打开自己的 `xxx.pages.dev`。

## 核心特性

1. **全程手机可完成**：注册、部署、验收都有手机路径；部署前按最终方案一次生成权限卡，一把 Custom Token 勾齐 Workers/D1/Pages/KV/R2 所需权限，Account ID 默认自动发现，避免分批补 token。
2. **$0 起步**：Cloudflare 免费层注册无需信用卡——静态资产请求免费不限量、Workers 100,000 请求/日、D1 写 100,000 行/日、KV 写 1,000/日、免费 `pages.dev` / `workers.dev` 子域；要花钱的只有可选的 R2（需绑卡）和域名（.com 约 $10.44/年），全部提前明示。
3. **自营订单可控**：选择网站自己收订单时，自动生成 `/admin` 订单后台；管理员密码只存慢哈希，初始密码首次登录强制修改，后台仅查看订单与更新状态。
4. **模块化积木**：14 个页面模块 × 8 个行业配方 × 6 套主题 token（设计思想启发自 homestead-framework）；后续改版就是聊天——"换个颜色""加个团队介绍"，靠模块锚点注释精准定位。
5. **SEO + GEO 内建**：语义 HTML、sitemap/robots、JSON-LD、AI 爬虫放行策略、GSC → Bing 提交链路，全部按 2026 年官方口径逐项核实。
6. **双模式**：agent 能执行命令（模式 A）→ wrangler 直接部署；agent 只能对话（模式 B）→ 生成完整代码，用户在手机 dashboard 拖拽 zip 上传。两条路都走得通。
7. **域名最后再说**：默认用免费子域先跑起来；确认值得买时才走 Registrar at-cost 或接入已有域名，避免用户第一天就花钱。

## 目录结构

```
cf-mobile-site-builder/                  ← 项目根
├── README.md                            ← 本文件
├── DESIGN.md                            ← 设计规格（整套 skill 的单一设计来源）
├── research/                            ← 调研底稿（Cloudflare 额度 / SEO+GEO / homestead 分析）
├── examples/                            ← 示例项目（本 skill 产出标准的活样例）
│   ├── nextagent-portfolio/             ← 双语单文件静态站（模块锚点 + token 主题 + SEO）
│   └── nextagent-portfolio-contact-worker/ ← D1 联系表单接口（CORS 白名单 + 蜜罐）
├── cf-mobile-site-builder/              ← skill 本体（安装与分发对象）
│   ├── SKILL.md                         ← 主控流程：8 阶段导航器
│   ├── references/
│   │   ├── 01-signup-and-token.md       ← 注册账号 + 验证邮箱 + API token（全手机路径）
│   │   ├── 02-intake-architecture.md    ← 需求访谈问卷 + 架构决策树 + 免费额度速查
│   │   ├── 03-module-library.md         ← 14 模块 manifest + 8 行业配方 + 6 主题 token
│   │   ├── 04-build-standards.md        ← 代码生成规范（单文件 / CSS 变量 / 性能 / 可访问性）
│   │   ├── 05-seo-geo.md                ← SEO + GEO 执行清单与代码片段
│   │   ├── 06-deploy.md                 ← 三条部署路径 + 部署后验证 + 排错
│   │   ├── 07-dynamic-and-domain.md     ← 动态功能（表单/D1/KV/R2）+ 域名（最后一步）
│   │   ├── 08-orders-admin.md           ← 自营下单 + 受保护订单后台
│   │   └── 09-motion-and-material.md   ← 质感与动效：玻璃 token、动效分档、帧率预算（按需读）
│   └── assets/
│       └── template-single-page.html    ← 单文件起始模板（token 块 + 模块骨架 + SEO 占位）
└── cf-mobile-site-builder.skill         ← 打包产物（Claude 可直接安装）
```

## 安装与使用

**① Claude（Cowork / Claude Code）**
- Cowork：安装 `cf-mobile-site-builder.skill` 文件（保存后自动出现在技能列表）。
- Claude Code：把内层 `cf-mobile-site-builder/` 目录（含 SKILL.md 的那个）放进项目 `.claude/skills/` 或个人 `~/.claude/skills/`。
- 然后直接说："我想做个网站"。

**② 其他 AI（DeepSeek / ChatGPT 等网页对话）**
- 把 `SKILL.md` 全文粘贴进对话，作为系统指令或第一条消息；流程进行到某阶段时，再把对应的 `references/0x-*.md` 粘贴进去。
- agent 没有执行能力也没关系——skill 内建模式 B：它会生成完整代码文件，指导用户在手机浏览器完成上传部署。

**③ 给最终用户的开场白示例**

> "我开了家火锅店，只有手机，想要个网站。"

任何类似的一句话即可触发全流程；agent 会从"你有 Cloudflare 账号吗"问起，一步一步带完 8 个阶段，每阶段结束报进度。

## 8 阶段流程一览

| 阶段 | 做什么 | 产出 |
|---|---|---|
| 0 开场三问 | 问账号与设备，agent 自检执行能力定模式 A/B | 一句话方案预告 |
| 1 注册 | 手机注册 Cloudflare 免费账户，**立刻验证邮箱** | 可登录的免费账户 |
| 2 需求访谈 | 两轮、每轮 ≤4 问：行业 / 受众 / 目标动作 / 语言 / 功能 | 需求卡（复述确认） |
| 3 架构决策 | 决策树从简到繁选型，核对免费额度、明示花钱项 | 方案卡 |
| 4 模块化搭建 | 行业配方 + 模块勾选 + 主题挑选 + 生成单文件代码 | 网站代码（逐屏过文案） |
| 5 SEO + GEO | on-page 校验 / sitemap + robots / JSON-LD / 内容改造 / 性能 | 可被 Google 与 AI 搜索理解的页面 |
| 6 部署上线 | 一次性权限卡 + API token + wrangler，或 dashboard 拖拽 zip | 线上网址（庆祝时刻） |
| 7 验收迭代 | 聊天式改版，改前留副本可回滚 | 用户满意的版本 |
| 8 域名（可选） | 评估是否值得买 → Registrar at-cost / 接入已有域名 | 自定义域名 |

## 事实时效性

skill 内所有额度、价格、dashboard 路径核实于 **2026-07**。Cloudflare 的界面与免费额度会变动，**一切以官方实时页面为准**；发现数字对不上时，先更新 `research/` 里的调研底稿（Cloudflare 能力、SEO/GEO 现状、homestead 分析共三份），再同步修改 skill 正文。

## 致谢

模块化"结构与皮肤分离"的设计思想参考了 NexAgent 的 homestead-framework（AGPL-3.0）。本 skill 仅借鉴其设计思想（模块 manifest、主题 token、行业配方的组织方式），未复制其任何代码。
