# 06 · 部署上线与迭代（三条路径 · 验证清单 · 排错）

> **什么时候读我**：阶段 6——网站文件已生成并经用户确认，要部署上线；阶段 7——上线后要改内容/换样式，改完重新发布（直接跳到「迭代与回滚」一节）。
> 前置：模式 A 走路径 A 之前，按 `./01-signup-and-token.md` B 部分从最终方案生成权限卡，一次创建完整 API token；Account ID 默认自动发现。

---

## 0 · 先选路径（30 秒定案）

| 处境 | 走哪条 | 一句话理由 |
|---|---|---|
| **模式 A**（你能执行命令） | **路径 A · wrangler** | 用户只出一次 token，其余你全程代办，最快最稳 |
| **模式 B**（你只能对话） | **路径 B · dashboard 拖拽** | 唯一纯手机、零命令行的路径 |
| 用户会用 GitHub / 想要「改完自动上线」 | **路径 C · Git 集成** | 进阶可选项，不是必需品 |

选之前提醒一句：Pages 项目的 **Direct Upload（wrangler 直传 / 拖拽）与 Git 集成双向不可互转**。想清楚再建项目——将来想换方式，只能另起新项目。

---

## 路径 A · wrangler 部署（模式 A：agent 在沙箱执行）

前置检查（缺一不可）：

- `CLOUDFLARE_API_TOKEN` 已设置且 verify 通过；其权限卡覆盖本轮确定使用的 Workers/D1/Pages/KV/R2；
- Wrangler 已自动识别唯一账户；只有多账户或发现失败时才设置 `CLOUDFLARE_ACCOUNT_ID`；
- **不要用 `wrangler login`**——它的 OAuth 回调在 `localhost:8976`，沙箱里走不通。

### A1 首选：Workers Static Assets（静态站官方推荐）

为什么首选：Cloudflare 官方已明确「新项目从 Workers 开始」（2025-04 官宣，Pages 转入仅维护）；静态资产**请求免费且不限量、存储不收费**，是免费层最稳的架构。

在项目根写 `wrangler.jsonc`（最小配置）：

```jsonc
{
  "name": "my-site",
  "compatibility_date": "2026-07-11",
  "assets": { "directory": "./dist" }
}
```

- `name`：将成为网址前缀 `<name>.<账户子域>.workers.dev`。≤63 字符，仅字母数字和 `-`，不能以 `-` 开头或结尾（建议全小写）。
- `assets.directory`：必须指向专用发布目录（推荐 `./dist` 或 `./public`），不要指项目根目录。否则 `.wrangler` 缓存、源码与配置可能被当作静态资产上传。

然后一条命令：

```bash
npx wrangler deploy
```

零配置替代（Wrangler ≥4.24.4）：`npx wrangler deploy --assets ./dist`（或 `npx wrangler deploy ./dist`），会交互式询问项目名并自动生成 wrangler.jsonc。沙箱无法交互时，老实写配置文件——还能把配置留档交付给用户。

可选项：`assets` 里的 `not_found_handling` 可设 `"single-page-application"` 或 `"404-page"`；目录内支持 `_headers`、`_redirects` 文件（与 Pages 同款）。
免费限额：**20,000 files / Worker version、单文件 25 MiB**；Worker 脚本本体 gzip 后 3 MB。普通静态站远碰不到线。

**首次部署必查**：workers.dev 网址要求账户先设置过子域（每账户一个，一次性设置）。让用户在 **Workers & Pages > Your subdomain > Change** 处设定，约 1 分钟。

### A2 备选：Pages（wrangler 直传）

```bash
npx wrangler pages project create <PROJECT_NAME>
npx wrangler pages deploy ./dist --project-name=<PROJECT_NAME>
```

- 上线地址 `https://<PROJECT_NAME>.pages.dev`；要预览环境就加 `--branch=<BRANCH_NAME>`（网址 `<BRANCH>.<PROJECT>.pages.dev`）。
- wrangler 直传上限 **20,000 files**（**不支持 zip**，直接指向目录）、单文件 25 MiB。

### A3 Workers 还是 Pages？（都免费，按场景挑）

| 场景 | 选 | 原因 |
|---|---|---|
| 默认：新项目、纯静态、或将来要加 API | **Workers Static Assets** | 官方主推，后续功能投入都在这边 |
| 用户已有域名放在别家 DNS，只想给子域加条 CNAME、不迁 NS | **Pages** | Pages 独有：外部 DNS 的 CNAME 子域（Workers 自定义域必须整域接入 CF zone，见 `./07-dynamic-and-domain.md`） |
| 项目将来可能交回用户自己拖 zip 更新（脱离 agent 独立维护） | **Pages** | 拖拽上传是 Pages 独有能力 |

### A4 带动态功能的部署注意（细节见 `./07-dynamic-and-domain.md`）

- **Worker + D1**（预约、留言等要存数据的）：

  ```bash
  npx wrangler d1 create <DB_NAME>          # 提示写入 binding 时选 Yes
  npx wrangler d1 execute <DB_NAME> --remote --file=./schema.sql
  npx wrangler deploy
  ```

  `--remote` 千万别丢：`d1 execute` 默认只作用于本地副本，丢了就是「本地有数据、线上是空库」的经典坑。`d1_databases` binding 必须写进 wrangler.jsonc。
- **R2 媒体库**：只有方案已确认且用户已完成 R2 开通时执行；同一把部署 token 应已含 **Workers R2 Storage Write**，直接 `wrangler r2 bucket create <BUCKET>` 后绑定。若此处才发现缺权限，说明 token ceremony 漏算，先整体审计权限卡，不要逐把补 token。
- **自营下单 + 管理员后台**：部署前读 `08-orders-admin.md`。后台认证先看有没有自有域名。**免费子域（默认场景）走密码模式**：测临时密码首次登录 → 强制改密 → 删除初始化 secret → 新密码重新登录（别在 `workers.dev` 上尝试建 Access 应用，会失败）。**仅有自有域名走 Access OTP** 时：测指定邮箱收验证码、未授权邮箱不能进入、未认证访问被 Access 拦截。两种模式都要验证未认证访问 `/admin` 或 `/api/admin/*` 不返回订单数据。
- **Pages Functions**（表单接口）：`functions/` 目录必须在**项目根**（不能塞进 dist）；只有 `wrangler pages deploy` 或 Git 集成会编译它，拖拽上传不编译。Functions 请求计入 Workers 免费 100k/日 配额。
- 动态接口部署完，用真实数据测一次提交，别只看页面渲染正常就收工。

### A5 输出与交棒

`wrangler deploy` 成功会打印线上 URL。把 URL 原样发给用户，请 TA **现在就用自己的手机打开**，然后一起走「部署后验证清单」。

---

## 路径 B · dashboard 拖拽上传（模式 B：纯手机操作）

Pages 独有能力，也是唯一零命令行路径。全程约 5–10 分钟（含文件准备）。

### B1 先把文件交到用户手上（agent 动作）

交付前自检：文件总数 **≤1,000**、单文件 **≤25 MiB**（拖拽路径的硬限制）；zip 根层必须有 `index.html`。

- **单文件站（默认架构，最顺）**：把完整 HTML 放进一个代码块发出 → 请用户全选复制 → 在手机上存成名为 `index.html` 的文件（一般借助备忘录/文档类 App 的「存储为文件」，各机型入口不同）→ 用手机文件管理器压缩成 zip（通常是长按文件 > 压缩，以机型为准）。
- **多文件站**：你的聊天环境若支持生成可下载文件，直接给一个组织好的 zip；若只能贴文本，逐个文件给出并标注相对路径，请用户建好目录结构后整体压缩。文件一多，手机上极易出错——模式 B 尽量把站点做成单文件（见 `./04-build-standards.md`）。
- 上传入口官方确认接受「a zip file or single folder of assets」；手机上选整个文件夹不现实，**一律给 zip**。

### B2 上传部署步骤（发给用户，一步一行，约 3 分钟）

1. 手机浏览器登录 `dash.cloudflare.com`。
2. 进入 **Workers & Pages**（小屏时在 ☰ 菜单里）。
3. 点 **Create application**。
4. 选 Pages 一侧的直接上传入口，点 **Get started**（Drag and drop your files 一档；文案以面板实际显示为准）。
5. 输入项目名——它就是网址前缀：`<项目名>.pages.dev`，用字母数字和 `-`。
6. 上传刚才那个 zip（手机上点一下上传区域即可唤起文件选择，不用真的「拖拽」）。
7. 点 **Deploy site**。
8. 等待部署完成，页面给出 `https://<项目名>.pages.dev`——点开看看。

### B3 拖拽路径的硬限制（发文件前核对，别让用户白忙一趟）

| 限制 | 数值/规则 | 对策 |
|---|---|---|
| zip 内文件数 | **≤1,000 files** | 精简合并；超限改走 wrangler 直传（上限 20,000 files，需模式 A） |
| 单文件大小 | **≤25 MiB** | 图片压成 WebP；视频等大文件要 R2（须绑卡，见 `./07-dynamic-and-domain.md`） |
| `functions/` 目录 | **不会被编译**（`_worker.js` 例外） | 表单等后端逻辑在此路径无效；要 Functions → 走路径 A 或 C |
| 项目类型 | Direct Upload 项目**永远不能**转成 Git 集成 | 将来要 git 自动化 = 新建项目 |

### B4 兜底：Workers 在线编辑器（zip 实在搞不定时）

Workers 有 dashboard 在线编辑器（Pages 没有），可以纯手机粘贴代码上线：

1. **Workers & Pages > Create application > Start with Hello World! > Get started** > 起名 > **Deploy**。
2. 打开刚建的 Worker，点 **Edit code**（`</>` 图标）。
3. 清空示例代码，粘贴 agent 给的 Worker 脚本（agent 需把整站 HTML 内嵌为一个返回 Response 的 Worker，注意反引号与转义）。
4. 点 **Save**，保存即部署。

注意代价：这样每次访问都算一次 Worker 请求，吃免费 100,000 requests/day 配额，失去静态资产"不限量"的优势——它只是 zip 实在传不上去时的兜底，不是主路径。

免登录练手场：`https://workers.cloudflare.com/playground`。

---

## 路径 C · GitHub 自动部署（进阶，简述）

适合会一点 GitHub、或想要「push 即上线」的用户。免费额度很充裕：Pages **500 builds/月**；Workers Builds **3,000 build minutes/月**（1 并发、单次 20 分钟超时）——个人站用不完。

1. 建仓库：手机浏览器开 `github.com/new`（或用 GitHub 移动 App），把网站文件传进仓库。
2. 回 Cloudflare dashboard：**Workers & Pages > Create application**，二选一：
   - Pages 路线：**Pages > Connect to Git** → OAuth 授权 → 选仓库 → 纯静态站一般无需 build command、输出目录指向 index.html 所在位置 → **Save and Deploy**；
   - Workers Builds 路线（官方新推荐）：**Import a repository** → 选仓库 → 按提示配置 → Save and Deploy。
3. 此后每次 push 自动构建部署；Pages 分支预览网址 `<BRANCH>.<PROJECT>.pages.dev`。

手机坑提示：OAuth 授权走弹窗，**手机浏览器可能拦截弹窗**（经验性提示）——请用户留意地址栏的「已拦截」标记并放行，不行就换个浏览器或开「桌面模式」重试。
再次提醒：Git 集成与 Direct Upload 双向不可互转，别试图在已有拖拽项目上「升级」，直接新建。

---

## 部署后验证清单（阶段 6 收尾，5–10 分钟）

逐项过，全部通过才算上线成功：

1. **网址打得开**
   - Pages：`https://<项目名>.pages.dev`
   - Workers：`https://<name>.<账户子域>.workers.dev`。打不开先查账户子域是否设置过：**Workers & Pages > Your subdomain > Change**（新账户必做一次）。
2. **手机真机体验**（让用户用自己的手机做——agent 侧的渲染不算数）：
   - 竖屏、横屏各扫一遍：无横向滚动、无文字溢出；
   - 主行动按钮（打电话/预约/下单）拇指好点，`tel:` 链接点了真的唤起拨号；
   - 不放大就能读清正文。
3. **跑分**：打开 `https://pagespeed.web.dev`，输入网址看移动端分数。按 `./04-build-standards.md` 规范生成的纯静态单文件站应当高分；分数异常优先查图片（缺宽高、体积过大——对照 `./05-seo-geo.md` 的性能三件事）。
4. **分享卡片**：把网址发进任一聊天工具（发给自己即可），看预览卡片的标题/描述是否体面——这就是将来客户转发时的门面（元信息见 `./05-seo-geo.md`）。
5. **内容终检**：占位图是否全部换成真图；电话、地址、营业时间无错字（这类错误上线后最伤生意）。

全部通过——**说恭喜，认真地说**。用户可能是人生第一次把自己的网站发上了互联网，这是庆祝时刻。庆祝完顺势预告阶段 7：「以后想改哪里，一句话告诉我就行。」

---

## 迭代与回滚（阶段 7：聊天式改版 → 重新发布）

### 每次改动的固定流程

1. **先留副本**（改前必做）：
   - 模式 A：复制一份当前文件留底（如 `index.v3.html`），或用 git 提交一次；
   - 模式 B：请用户保留上一版 zip，别删。
   为什么：聊天式改版容易「越改越歪」，必须随时能一步退回。
2. **模块级定位，不重写整页**：生成的 HTML 里每个板块都包着 `<!-- module:xxx -->` 注释锚点（`./04-build-standards.md` 规范）。把用户口语映射成最小修改：
   - 「换个颜色/风格」→ 只改顶部 CSS 变量 token 块（主题库见 `./03-module-library.md`）；
   - 「这句话改成…」→ 定位到对应 `<!-- module:xxx -->` 块内改文案；
   - 「加个团队介绍 / 去掉价目表」→ 按 `./03-module-library.md` 整块插入或删除。
3. **重新部署 = 重复第一次的动作**：
   - 路径 A：重跑同一条 `npx wrangler deploy`（或 `npx wrangler pages deploy ./dist --project-name=<NAME>`）；
   - 路径 B：重新打 zip → dashboard 进入**同一个** Pages 项目上传新版本（入口文案以面板为准）——注意是更新现有项目，不是再建一个新项目；
   - 路径 C：push 即自动部署。
4. **验收**：请用户刷新页面确认；手机浏览器缓存顽固时，用无痕窗口打开一次。

### 回滚（改坏了怎么办）

- 通用保险（任何路径都行）：拿第 1 步留的副本按原命令再部署一遍，即回到旧版。
- Pages 额外福利：平台保留历史部署（preview 部署数量不限），可在 dashboard 该项目的部署记录里回滚（rollback）到任一历史版本——入口文案以面板实际显示为准。

### 迭代不用心疼额度

静态资产请求**免费且不限量**——改多少轮、访客看多少次都不花钱；只有 Worker / Pages Functions 的动态请求计入免费 100,000 请求/日。放心快速迭代。

---

## 排错速查表（部署环节高频问题）

| # | 症状 | 原因 | 解法 |
|---|---|---|---|
| 1 | 部署报 403，错误码 **10034**（email_verification_required） | 邮箱没验证 | 去邮箱点验证链接；找不到就 **My Profile > Email Address > Send verification email** 重发（详见 `./01-signup-and-token.md`） |
| 2 | 网站时好时坏，报 **Error 1027** | Workers/Functions 免费额度 100,000 请求/日 用尽（UTC 00:00 重置） | 等重置；长期方案：能静态的都静态化（静态资产请求不限量） |
| 3 | 自定义域名打开报 **522** | 绕过面板手动加了 CNAME | 必须先在 Pages 项目 **Custom domains** 里走添加流程（见 `./07-dynamic-and-domain.md`） |
| 4 | 部署「成功」但访问 404 | `assets.directory` 指错了目录（index.html 不在配置指向的目录里） | 核对 wrangler.jsonc 的目录与 index.html 实际位置，改对后重新 deploy |
| 5 | wrangler 报认证/权限失败 | 权限卡漏组件、账户范围选错，或 token 已撤销 | 先 verify，再按最终方案整体审计同一把 Custom Token；不要一个错误补一把 token |
| 6 | 拖拽上传失败/卡住 | zip 超过 **1,000 files**，或有单文件 > **25 MiB** | 减文件数、压大图；或改走 wrangler 直传（20,000 files，需模式 A） |
| 7 | 表单/接口不工作（拖拽上传的项目） | 拖拽上传**不编译 `functions/` 目录**（`_worker.js` 例外） | 改用 `npx wrangler pages deploy` 或 Git 集成部署 |
| 8 | D1 本地测试有数据，线上是空的 | `wrangler d1 execute` 默认只作用于本地副本 | 重跑并加 **`--remote`**：`npx wrangler d1 execute <DB> --remote --file=./schema.sql` |
| 9 | workers.dev 网址打不开（新账户） | 账户级子域还没设置 | **Workers & Pages > Your subdomain > Change** 设置一次即可 |
| 10 | Worker/项目名被拒绝 | 名字超 63 字符、含非法字符、或以 `-` 开头/结尾 | 只用字母数字和 `-`，控制长度 |
| 11 | 在 dashboard 关掉了 workers.dev 访问，deploy 后又自动开了 | wrangler 配置没写 `workers_dev = false`，每次 deploy 会重新开启 | 在 wrangler 配置里显式写上再部署 |
| 12 | 想把拖拽项目改成 Git 自动部署（或反向） | Direct Upload 与 Git 集成**双向不可互转** | 新建项目走目标方式，再把域名/网址迁过去并告知用户 |

表外问题的去处：域名与动态功能 → `./07-dynamic-and-domain.md`；免费额度规划 → `./02-intake-architecture.md`；收录与 SEO → `./05-seo-geo.md`。

---

## 事实来源说明

本文所有数字、命令与 dashboard 路径均出自 2026-07 对 Cloudflare 官方文档的调研存档；面板按钮文案如与本文不符，以页面实际显示为准。
