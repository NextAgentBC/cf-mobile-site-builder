# 01 · 注册 Cloudflare 账号 + 准备 API token（全手机路径）

> **什么时候读我**：阶段 1（用户还没有 Cloudflare 账号，从零注册 → 读 A 部分）；阶段 6 部署前（模式 A 需要用户提供 API token 与 Account ID → 读 B、C 部分）。
> 模式 B（你只能对话、不能执行命令）只需要 A 部分；B、C 部分整体跳过——dashboard 拖拽部署不需要任何 token。

---

## A 部分 · 注册 Cloudflare 账号（手机浏览器，全程约 5 分钟）

入口分流：用户在阶段 0 说过「已经有账号」的，不用重新注册——直接跳 A2 检查邮箱验证状态（登录后 dashboard 是否还在提示验证邮箱；或进 **My Profile > Email Address** 看状态）。没验证的补验证，验证过的直接去阶段 2。

### A0 开始前先让用户安心

主动讲清三件事。为什么：用户第一次面对英文控制台，最大的顾虑是"是不是要花钱、要绑卡"，先消除顾虑再给步骤，配合度完全不同。

- 免费计划注册**只需要一个邮箱 + 自设密码**——不要信用卡，不要手机号。支付方式只在将来主动开通付费订阅时才会被要求。
- 全程手机浏览器完成，不用下载任何 App。
- 我们整套建站默认走 $0 方案；可能花钱的只有两件事（买自己的域名、开 R2 存超大文件），都在很靠后的阶段，到时会提前明说、由用户拍板。

### A1 注册步骤（发给用户，一步一行）

先预告：「这一步大约 2 分钟。」

1. 打开手机浏览器，访问：`https://dash.cloudflare.com/sign-up`
2. **Email** 栏：填你最常用、现在就能收信的邮箱（等下马上要收验证邮件）。
3. **Password** 栏：设一个密码，自己记牢。
4. 点 **Create Account**。
5. 如果弹出人机验证（拼图、勾选框之类，不一定出现，以页面实际显示为准），照提示完成即可。
6. 完成后进入 Cloudflare dashboard 主页——同时一封验证邮件已自动发往你的邮箱。

dashboard 是响应式网页，手机浏览器可以正常操作；个别页面在小屏上需要左右滑动或点 ☰ 展开菜单，属正常现象。

### A2 立刻验证邮箱（本阶段最关键的一步，别拖）

注册完成后的**第一件事**：切到邮箱 App，打开 Cloudflare 发来的验证邮件，点击里面的验证链接。约 1 分钟。

为什么必须现在做（把原因用大白话讲给用户，不要只下命令）：

- **邮箱不验证 = 不能部署 Worker**。部署时 API 直接拒绝：403，错误码 `10034`（`workers.api.error.email_verification_required`）。拖到阶段 6 才发现，会在最激动人心的上线环节被卡住。
- **邮箱不验证 = 不能买域名**。将来阶段 8 想要自己的域名，Registrar 同样要求邮箱已验证。
- 未验证状态下，部分 dashboard 操作本身也会被禁止。早晚要做，不如现在。

给用户的示例说法（用自己的话说，别照念）：

> 「现在去邮箱点一下 Cloudflare 发来的验证链接。不点的话账号是"半激活"状态，到发布网站那一步会被直接拦下来。现在花 1 分钟，省掉之后的卡壳。」

### A3 找不到验证邮件怎么办

按顺序排查：

1. 等 1–2 分钟，下拉刷新收件箱。
2. 翻**垃圾邮件 / 广告邮件**文件夹（验证邮件常被分错类）。
3. 还是没有 → 回 dashboard 手动重发：
   - 点右上角头像，进入 **My Profile**
   - 找到 **Email Address** 区域
   - 点 **Send verification email**
4. 重发的频率限制官方未写明——短时间内别连点，以页面提示为准。
5. 仍然收不到 → 大概率注册时邮箱拼错了。确认拼错的话，用正确邮箱重新走一遍注册。

### A4 阶段 1 成功标准

两条都满足才算完成：

- [ ] 能用 email + 密码登录 `dash.cloudflare.com`
- [ ] 验证链接已点过，dashboard 不再提示验证邮箱

达成后向用户报进度（「第 1/8 步完成」），进入阶段 2 需求访谈。
**此时不要让用户建 API token**——现在还用不上；token 早建早闲置，反而多一分泄露风险。到阶段 6 部署前再回来做 B 部分。

---

## B 部分 · 一次创建完整 API token（仅模式 A；约 3–5 分钟）

### B0 什么时候需要 token

| 情况 | 需要吗 |
|---|---|
| 模式 A：agent 用 Wrangler 代部署 | **需要**。通常只需一把按最终方案定制的 token；Account ID 由 agent 自动发现 |
| 模式 B：用户在 dashboard 拖拽上传 | **不需要**，整个 B 部分跳过 |

铁律：**绝不索要账户密码**。token 可收窄、可撤销，密码不行。

### B1 冻结方案并生成「权限卡」

不要看到静态页面就急着创建 Workers token。先按已确认的完整方案一次列齐本轮需要的组件；一把 Custom Token 可以包含同一账户内的多项最小权限。

| 最终方案 | 一把 Custom Token 的 Account 权限 |
|---|---|
| Workers Static Assets 纯静态站 | **Workers Scripts – Edit** |
| 静态站 + 表单 Worker + D1 | **Workers Scripts – Edit** + **D1 – Edit** |
| Pages 直传 | **Cloudflare Pages – Edit** |
| Pages + 独立 Worker + D1 | **Cloudflare Pages – Edit** + **Workers Scripts – Edit** + **D1 – Edit** |
| 确认使用 KV | 在上述基础上加 **Workers KV Storage – Edit** |
| 确认使用 R2 媒体库 | 在上述基础上加 **Workers R2 Storage Write** |
| 自营订单后台 · 免费子域（密码模式，**默认场景**） | **Workers Scripts – Edit** + **D1 – Edit**，无需任何 Access 权限 |
| 自营订单后台 · 有自有域名（Access 邮箱 OTP） | 在密码模式基础上加 **Access: Organizations, Identity Providers, and Groups Write** + **Access: Apps and Policies Write** |

执行规则：

- 只有 Workers Scripts 时可用模板 **Edit Cloudflare Workers**；包含 D1/Pages/KV 时统一选 **Create Custom Token**，一次勾齐权限。
- 普通网页图片属于静态资产，不需要 R2。只有动态上传、长期素材库、单文件超 25 MiB 或明确要与站点版本解耦时才选 R2。
- 若方案已确认用 R2，用户需先在 **R2 Object Storage** 完成开通/支付方式确认，再创建 token；随后把 **Workers R2 Storage Write** 与 Workers/D1 等权限放进同一把 Custom Token。不要部署一半才补 R2 token。
- Turnstile widget 默认让用户在 dashboard 创建，不扩大部署 token。
- 给用户步骤前先说清权限卡，例如：`这次只需要 Workers Scripts: Edit + D1: Edit，限定到你的一个账户。`

### B2 一次性创建步骤（用户只回复一次）

先预告：`这一步约 3–5 分钟。我已经把权限一次算好；完整走完下面步骤，最后只需把 token 发给我。不要给密码，也不用先找 Account ID。`

1. 打开 `https://dash.cloudflare.com/profile/api-tokens`（或 **My Profile > API Tokens**）。
2. 点 **Create Token**。
3. 按权限卡选择：
   - 只有 Workers Scripts：**Edit Cloudflare Workers > Use Template**；
   - 含 D1/Pages/KV/R2：**Create Custom Token > Get started**，在 **Permissions** 一次添加权限卡的所有行。
4. 在 **Account Resources** 选 **Include > Specific account > 你的账户**，不要保留所有账户。
5. 继续到确认页，检查没有多余权限，然后创建。
6. 复制只显示一次的 token，直接发到当前一对一对话。

**节奏例外**：token ceremony 是一个完整操作组，必须一次发完。除非用户明确卡住，不要拆成“先 Workers、再 D1、再 Account ID”三轮。

### B3 安全须知

- token 只发当前一对一对话，不经群聊、截图或公开渠道中转。
- token 只显示一次；泄露时回 **API Tokens** roll 或删除。
- 完成首次部署和本轮即时改版后再提醒删除。不要在用户刚打开第一版、马上还要改主题时催删。

### B4 Account ID 默认自动发现

拿到 token 后先让 Wrangler/API 自动识别账户；单账户用户通常不需要再操作。仅在列出多个账户、自动发现受限或用户指定另一个账户时，再让用户从 **Account Home > Copy account ID** 或 **Workers & Pages > Account details** 复制 Account ID。

### B5 agent 侧：验证、发现账户、使用

```bash
curl "https://api.cloudflare.com/client/v4/user/tokens/verify" \
  -H "Authorization: Bearer <TOKEN>"
```

确认 `"success": true` 后设置：

```bash
export CLOUDFLARE_API_TOKEN=<TOKEN>
export CLOUDFLARE_ACCOUNT_ID=<ACCOUNT_ID>  # 仅多账户或自动发现失败时需要
```

不要用 `wrangler login`；agent/CI 环境使用 token。token 只放环境变量或当前会话，不写入 HTML、配置、README 或日志，也不回显原文。

### B6 故障速查

| 现象 | 多半是 | 处理 |
|---|---|---|
| verify 失败 | 复制不完整，或 token 已 roll/删除 | roll 新密文后重试 |
| verify 通过但 deploy 权限不足 | 权限卡漏组件，或选错账户 | 停止部署，按最终方案整体审计权限卡；不要逐个报错、逐把补 token |
| Workers 成功，`d1 create` 报 10000/7403 | 用了 Workers 模板，漏了 **D1 – Edit** | 承认权限规划失误；重建一把 Workers Scripts + D1 的 Custom Token，一次替换旧 token |
| deploy 报 10034 | 邮箱未验证 | 回 A2 验证邮箱 |

### B7 部署前自查

- [ ] 邮箱已验证
- [ ] 权限卡覆盖最终方案的全部组件
- [ ] token verify 通过
- [ ] `CLOUDFLARE_API_TOKEN` 已设置；仅必要时补 `CLOUDFLARE_ACCOUNT_ID`

---

## C 部分 · 给 agent 的话术：向零基础用户解释 API token

用户十有八九会问「这个 token 是什么？给你安全吗？」。解释要点如下——**用自己的话说，别照念**，并跟随用户的语言与用词习惯：

**核心类比**：

> 「API token 像一把按清单配齿的临时施工钥匙，不是家门钥匙。我们先把这次要做的事列清楚——例如发布网站、建留言库、建图片桶——钥匙只允许这些操作，并且只限你的一个账户。密码、邮箱登录和付款设置都碰不到；做完并改到满意后删掉，网站照常运行。」

常见追问与答法：

- 「你会看到我的密码吗？」——不会。全程不需要密码，我也永远不会向你要。任何人（包括自称客服的）找你要 Cloudflare 密码，都不要给。
- 「给了 token 会被扣钱吗？」——token 碰不到付款设置。R2 等用量计费组件必须先由你本人知情开通；不开通时 token 本身不会替你开通或付款。
- 「我操作错了怎么办？」——token 建错了删掉重来就行，一分钟的事，不会弄坏账号。
- 「为什么不直接给你账号密码让你登录？」——没必要也不安全。窄权限 token 是官方为自动化工具设计的标准做法：权限最小、随时可撤、出事可查。

顺带的防骗提醒（值得主动说一句）：这个 token 只在我们这次部署里用。今后如果有任何人、任何网站在别的场合找你要 Cloudflare 的 token、验证码或密码，先当成骗子。模式 B 的用户全程不需要提供任何 token——有"客服"来要，一律不给。

节奏提醒（对 agent）：token ceremony 本身就是“一次一组”的完整单元——权限卡与全部点击步骤一次发完，用户最后只回复 token。用户卡住时再问「你现在屏幕上看到什么？」并对症处理，不要预先拆轮次。

---

## 事实来源说明

本文的错误码、限制、路径与命令均出自 2026-07 对 Cloudflare 官方文档的调研存档；dashboard 按钮文案如与本文不一致，以页面实际显示为准。下一步部署：`./06-deploy.md`。
