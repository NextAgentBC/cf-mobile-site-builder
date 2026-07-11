# Cloudflare 免费建站能力调研报告（2026 年 7 月，手机-only + AI Agent 场景）

数据来源以 developers.cloudflare.com 官方文档为主（文中附 URL），官方文档无法确证的条目标注 [未验证] 或注明来源性质。

---

## 一、注册（Signup）

- **入口与步骤**：访问 `https://dash.cloudflare.com/sign-up`，只需填 **Email + Password**，点 **Create Account** 即完成。注册后 Cloudflare 自动发送验证邮件。（https://developers.cloudflare.com/fundamentals/account/create-account/）
- **邮箱验证**：必须做。未验证邮箱时部分 dashboard 操作被禁止。更关键的是：**未验证邮箱无法部署 Workers**，API 返回 403 / error code `10034` `workers.api.error.email_verification_required`。Registrar 买域名也要求已验证邮箱（https://developers.cloudflare.com/registrar/get-started/register-domain/）。找不到邮件可在 **My Profile > Email Address > Send verification email** 重发；重发频率限制官方未写明 [未验证]。
- **免费计划不需要信用卡、不需要手机号**：注册流程只有 email+password。支付方式只在开通付费订阅时才要求（https://developers.cloudflare.com/billing/understand/billing-policy/）。Registrar 联系人表单里需要填电话号码，但那只在买域名时出现。
- **手机浏览器可用性**：dash.cloudflare.com 为响应式 Web，注册/管理在手机浏览器可完成 [实操性判断，未验证]。注册时可能出现人机验证挑战 [未验证]。

---

## 二、产品与免费额度（2026 年当前准确数字）

### Workers Free plan（https://developers.cloudflare.com/workers/platform/limits/ 与 /workers/platform/pricing/）
- 请求：**100,000 requests/day**（账户级，UTC 00:00 重置；超限返回 Error 1027）
- CPU：**10 ms CPU time / invocation**（平均 Worker 仅用 ~2.2 ms；超限 Error 1102）
- 内存 128 MB / isolate；Worker 体积（gzip 后）**3 MB**（付费 10 MB）；启动时间 ≤1 s；子请求 50/request
- Workers Logs 免费 200,000 events/day、保留 3 天
- **workers.dev 子域**：每账户一个，格式 `<worker-name>.<account-subdomain>.workers.dev`；在 **Workers & Pages > Your subdomain > Change** 处设置；Worker 名 ≤63 字符、仅字母数字和 `-`（https://developers.cloudflare.com/workers/configuration/routing/workers-dev/）

### Workers Static Assets —— 2026 年官方推荐的静态托管方式
- **官方明确转向**：Cloudflare 2025-04-08 官宣："Now that Workers supports both serving static assets and server-side rendering, **you should start with Workers**. Cloudflare Pages will continue to be supported, but, going forward, all of our investment, optimizations, and feature work will be dedicated to improving Workers."（https://blog.cloudflare.com/full-stack-development-on-cloudflare-workers/）。docs 有迁移指南与功能对照矩阵（https://developers.cloudflare.com/workers/static-assets/migration-guides/migrate-from-pages/）。
- **静态资产请求免费且不限量，存储不收费**（https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/）
- 免费限额：**20,000 files / Worker version**（付费 100,000），**单文件 25 MiB**（https://developers.cloudflare.com/workers/platform/limits/#static-assets）
- 配置：wrangler.jsonc 中 `assets.directory`；`not_found_handling` 可设 `"single-page-application"` 或 `"404-page"`；`run_worker_first` 控制 Worker 先行。免费层注意：`run_worker_first` 匹配的请求计入 100k/日，超限直接返回 429 而不回退到静态资产。
- 支持 `_headers` 和 `_redirects` 文件（与 Pages 同款）。

### Pages Free plan（https://developers.cloudflare.com/pages/platform/limits/）
- **500 builds/month**，1 个并发构建，单次构建 20 分钟超时
- **带宽/请求**：静态资产请求 "free and unlimited"，无 egress/带宽收费 → 实际即无限带宽
- 文件：**20,000 files/site**、**25 MiB/file**
- **100 custom domains/项目**；账户 100 projects（软限制）；preview 部署数量不限
- 子域：`<PROJECT_NAME>.pages.dev`，分支预览 `<BRANCH>.<PROJECT>.pages.dev`
- **Direct Upload 限制**（https://developers.cloudflare.com/pages/get-started/direct-upload/）：Wrangler 方式 20,000 files（**不支持 zip**）；dashboard 拖拽（Drag and drop）方式 **支持 zip 或文件夹**，但上限 **1,000 files**；两者单文件 25 MiB
- Pages Functions 请求计入 Workers 免费 100k/日 配额（与 Workers 共享）

### D1（SQLite）免费额度（https://developers.cloudflare.com/d1/platform/limits/）
- **Rows read: 5,000,000/day；Rows written: 100,000/day**（UTC 重置）
- 存储：账户总计 **5 GB**；单库最大 **500 MB**（付费 10 GB）；免费 **10 个数据库**
- Time Travel（时间点恢复）免费 7 天；每次 Worker invocation 最多 50 次 D1 查询（免费）

### R2（对象存储）免费额度（https://developers.cloudflare.com/r2/pricing/）
- **10 GB-month 存储/月；Class A 操作 1,000,000/月（写类）；Class B 操作 10,000,000/月（读类）；egress 永久免费**；Delete 操作免费；免费额度仅适用 Standard storage
- **开通需要绑定支付方式（仍然如此）**：官方 get-started 写明需 "Complete the checkout flow to add an R2 subscription"（https://developers.cloudflare.com/r2/get-started/），且 "You must purchase R2 before you can generate an API token"（https://developers.cloudflare.com/r2/api/tokens/）。社区 2024–2026 大量帖子确认免费层也要绑卡。可用支付方式：Visa/Mastercard/Amex/Discover/**PayPal/Apple Pay/Google Pay**/Stripe Link/UnionPay —— 手机用户可用 Apple Pay/Google Pay 完成。

### KV 免费额度（https://developers.cloudflare.com/workers/platform/pricing/#workers-kv）
- **Reads: 100,000/day；Writes: 1,000/day；Deletes: 1,000/day；List: 1,000/day；存储 1 GB**（UTC 重置，超限该类操作直接报错）

### Turnstile（CAPTCHA 替代）（https://developers.cloudflare.com/turnstile/plans/）
- **免费**：最多 **20 widgets/账户**、10 hostnames/widget、**挑战次数不限**、所有 widget 类型（Managed/Non-interactive/Invisible）、WCAG 2.2 AAA、7 天分析回看；可独立使用（网站不必接入 CF CDN）
- **不存在名为 "Cloudflare Forms" 的独立产品**。表单场景的标准做法：静态表单 + Pages Functions / Worker 处理 + Turnstile 防滥用。

### Email Routing（现已并入 "Email Service" 产品）（https://developers.cloudflare.com/email-service/platform/pricing/）
- **入站转发（Email Routing）免费且 Unlimited**
- 限制：**200 条路由规则/域**、**200 个已验证目的地址/账户**、入站邮件 ≤25 MiB；目的地址必须先验证；前提是域名作为 zone 接入 Cloudflare
- 出站发信（Email Sending，Beta）：免费仅限发到本账户已验证地址；对外群发为付费 $0.35/1,000 emails

### 其他相关免费额度
- **Workers Builds**（Git 自动构建）：免费 **3,000 build minutes/月**、1 并发、20 min 超时
- Hyperdrive 免费 100,000 queries/day；Durable Objects 免费计划仅 SQLite 后端、100,000 requests/day

---

## 三、手机-only 部署路径（逐项核实）

### a. Pages Direct Upload（dashboard 拖拽，手机浏览器）
- 路径：**Workers & Pages > Create application > Get started（Drag and drop your files）> 输入项目名 > 上传 > Deploy site**
- **官方确认拖拽方式接受 "A zip file or single folder of assets"** —— 手机上传单个 zip 是最现实路径。上限 1,000 files、25 MiB/file。
- 注意：拖拽上传**不编译 `functions/` 目录**（`_worker.js` 可以）；Direct Upload 项目日后**不能**改成 Git 集成。

### b. Workers dashboard 在线编辑器（手机浏览器粘贴代码部署）
- 可行。dashboard 流程：**Workers & Pages > Create application > Start with Hello World! > Get started > 命名 > Deploy**，然后 **选中 Worker > Edit code（`</>`）> 粘贴代码 > Save** 即部署。Quick Editor 是 Workers 独有（Pages 无此功能）。
- 免登录试玩：**Playground** `https://workers.cloudflare.com/playground`。

### c. Wrangler CLI（AI agent 沙箱内运行）
- **静态站 → Workers Static Assets**（推荐）：
  - 零配置交互式（Wrangler ≥4.24.4）：`npx wrangler deploy ./dist` 或 `npx wrangler deploy --assets ./dist`，会交互式询问项目名并自动生成 wrangler.jsonc
  - 标准方式：wrangler.jsonc 写 `{"name":"my-site","compatibility_date":"2026-07-11","assets":{"directory":"./dist"}}` 后 `npx wrangler deploy`
- **Pages 部署**：
  - `npx wrangler pages project create <PROJECT_NAME>`
  - `npx wrangler pages deploy <BUILD_OUTPUT_DIR> --project-name=<PROJECT_NAME>`（预览环境加 `--branch=<BRANCH_NAME>`）
- **Worker + D1 绑定**（https://developers.cloudflare.com/d1/get-started/）：
  - `npx wrangler d1 create <DB_NAME>`（提示时选 Yes 自动把 `d1_databases` binding 写入 wrangler.jsonc）
  - `npx wrangler d1 execute <DB_NAME> --remote --file=./schema.sql`（远程建表；`--local` 只动本地）
  - `npx wrangler deploy`
- **非交互认证（CI/agent 必用）**：环境变量 **`CLOUDFLARE_API_TOKEN`**（必需）+ **`CLOUDFLARE_ACCOUNT_ID`**（多账户时必需）。官方 Pages CI 示例即 `CLOUDFLARE_ACCOUNT_ID=<ID> npx wrangler pages deploy <DIR> --project-name=<NAME>`。
  - `wrangler login` 是 OAuth 浏览器流（回调 localhost:8976），在云沙箱里麻烦，**agent 场景应直接用 API token**。

### d. API token 创建（手机 dashboard 完成后交给 agent）
- 路径：`https://dash.cloudflare.com/profile/api-tokens` = **My Profile > API Tokens > Create Token**
- **Workers 部署**：用模板 **"Edit Cloudflare Workers" > Use Template**，把 Account/Zone 资源收窄到目标账户
- **Pages 部署**：Custom Token > **Permissions: Account – Cloudflare Pages – Edit**
- token 密文**只显示一次**；可用 `curl https://api.cloudflare.com/client/v4/user/tokens/verify -H "Authorization: Bearer <TOKEN>"` 验证
- **Account ID 位置**：Account Home 页账户行的菜单 > **Copy account ID**；或 **Workers & Pages 页右侧 Account details** 处 Click to copy

### e. GitHub 手机路径（git-push 自动部署）
- GitHub 网页（github.com/new）或 GitHub 移动 App 均可建仓库
- **Pages Git 集成**：**Workers & Pages > Create application > Pages > Connect to Git** → OAuth 授权 → 选仓库 → 设 build command / output directory → **Save and Deploy**；此后每次 push 自动构建
- **Workers Builds（新推荐）**：**Create application > Import a repository** → 选仓库 → 配置 → Save and Deploy
- 注意：Pages 的 Git 集成与 Direct Upload **双向不可切换**；OAuth 授权弹窗在手机浏览器可能被拦截 [经验性提示]
- 2026 年新动向：Cloudflare 已支持 **AI agent 编程式创建账户、付费、注册域名并直接获得 API token**，见 2026-04-30 官方博客 https://blog.cloudflare.com/agents-stripe-projects/

---

## 四、域名（Registrar 与自定义域）

- **平价（at-cost）**：官方承诺无加价（https://developers.cloudflare.com/registrar/）
- **.com 现价约 $10.44/年**（= Verisign 批发价 $10.26 + ICANN 费 $0.18；注册与续费同价）[第三方跟踪站数据，未经官方文档直接验证]
- **购买流程**：dash > **Register domains** 页搜索 → Purchase → 选年限 → 填联系人（**电话号码必填**，仅 ASCII）→ 支付 → Complete purchase。前提：**账户邮箱已验证**。限制：域名强制使用 Cloudflare nameservers、不支持 IDN。
- **免费计划绑定自定义域**：完全可以。
  - **Pages**：项目 > **Custom domains > Set up a domain**。apex 域必须把域名作为 zone 接入 Cloudflare（改 NS）；子域可以只在外部 DNS 加 CNAME 指向 `<site>.pages.dev`（但必须先在 Pages 面板走 Add a custom domain 流程，否则 522）。
  - **Workers**：Worker > **Settings > Domains & Routes > Add > Custom Domain**，自动建 DNS + 证书。**前提：域名必须是本账户的 Cloudflare zone**。
- **免费子域确认**：`<project>.pages.dev` 和 `<worker>.<account-subdomain>.workers.dev` 均免费。

---

## 五、新手常见坑（2025–2026 实证清单）

1. **R2 必须绑支付方式才能开通**（免费额度内不扣费）；手机可用 Apple Pay/Google Pay。不开 R2 不影响 Workers/Pages/D1/KV 使用。
2. **邮箱未验证 → 无法部署 Worker**（403 / error 10034），也无法买域名。注册后第一件事点验证邮件（可能在垃圾箱）。
3. **workers.dev 子域/route**：账户首次需在 Workers & Pages 设置子域；dashboard 关闭 route 但 wrangler 配置没写 `workers_dev = false`，下次 deploy 会自动重新开启。
4. **D1 本地/远程双库**：`wrangler d1 execute` 默认作用于本地副本，忘加 `--remote` 会出现"本地有数据线上是空的"经典问题；binding 必须写进 wrangler.jsonc；dashboard 建的 Worker 要在 **Bindings 标签页**手动加。
5. **Pages `functions/` 目录约定**：必须在项目根目录（不能在 dist 里）；文件路径即路由；**dashboard 拖拽上传不编译 functions**，带 Functions 的项目必须用 `wrangler pages deploy` 或 Git 集成（`_worker.js` 例外）。
6. **Direct Upload 与 Git 集成互斥且不可互转**，建项目前想清楚。
7. **拖拽上传限 1,000 files**——手机场景建议打成 zip 且控制文件数，或改走 wrangler（20,000 files）。
8. 免费日配额 UTC 00:00 重置：Workers/Functions 100k 请求/日、**KV 写只有 1,000/日**（做计数器/评论区秒超）、D1 写 100k 行/日。静态资产请求不限量，所以"纯静态站 + 少量 API"是免费层最稳架构。
9. **沙箱/CI 里不要用 `wrangler login`**，直接设 `CLOUDFLARE_API_TOKEN`（+`CLOUDFLARE_ACCOUNT_ID`）环境变量。
10. 单文件 25 MiB 上限：视频等大文件放 R2 公开桶或其自定义域。
11. **自定义域 522**：绕过 Pages 面板直接手动加 CNAME 会 522，必须先在项目 Custom domains 里添加。
12. Registrar 域名强制 Cloudflare NS；ICANN 注册人邮箱验证不完成会被 hold 并停解析。
13. Email Routing 目的邮箱必须先验证；免费出站发信只能发给本账户已验证地址。
14. workers.dev 场景 Worker 名 ≤63 字符、不能以 `-` 开头结尾。
15. **选型**：官方明确"新项目从 Workers 开始"，Pages 只维护不加新功能；但 Pages 两点独有优势——支持 NS 不在 Cloudflare 的自定义子域（CNAME 方式）和纯 dashboard 拖 zip 上传。教程若求最简"手机拖 zip 上线"，用 Pages 拖拽；若走 agent+CLI，用 Workers assets。
16. 本地开发端口：`wrangler dev` 8787 vs `wrangler pages dev` 8788。
17. Pages 免费构建 500 次/月；Workers Builds 3,000 分钟/月。

**关键结论**：手机-only 用户 + 带沙箱的 AI agent 的最优路径——(1) 手机浏览器注册并点验证邮件（无卡无手机号）；(2) 手机 dashboard 创建 API token 并复制 Account ID；(3) agent 在沙箱用 `CLOUDFLARE_API_TOKEN` + `npx wrangler deploy --assets`（或 `wrangler pages deploy`）部署；(4) 需要数据库时 `wrangler d1 create` + `--remote` 执行 schema；(5) R2 是唯一需要绑支付方式的免费组件；(6) 免费自定义域两条路：Pages CNAME 子域或整域接入 CF zone。
