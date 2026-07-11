# 07 · 动态功能与域名（表单 / D1 / KV / R2 / 自定义域 / 邮箱转发）

> **什么时候读我**：阶段 3 的方案里含表单、数据库或大文件时读 A–C 部分；阶段 8（第 8/8 步）用户问"能不能用自己的域名/邮箱"时读 D–E 部分。
> 上游：决策树与免费额度依据见 `02-intake-architecture.md`；基础部署与排错见 `06-deploy.md`。
> 额度与价格为 2026-07 数据，以 Cloudflare 官方页面实时显示为准。

---

## A · 联系表单（最常见的动态需求）

### 方案 1（推荐）：一个 Worker 接口收表单

原理一句话：静态页面里的 `<form>` 把数据 POST 给一个小 Worker，Worker 验证后**存进 D1**（默认做法，老板随时翻记录；建表见 B 部分）。必须提前把“存储”和“通知”说成两件事：D1 成功写入不等于用户会收到邮件。

送达选项在阶段 2 就确认：

| 用户要什么 | 方案 | 前提 |
|---|---|---|
| 只要不丢记录 | Worker + D1 | 免费子域即可 |
| Cloudflare 原生邮件通知 | Worker + D1 + Email Service send binding | 必须有自有域名接入 Cloudflare DNS，验证发件域与收件地址；`workers.dev` 不能作为邮件域名 |
| 没域名但必须邮件通知 | 经用户同意接第三方表单/邮件服务 | 数据会经过第三方，方案卡必须明示 |

不要把 Email Routing 说成“表单发信”：Email Routing 负责把发到 `hello@自有域名` 的**入站邮件**转发到已有邮箱；表单通知属于 Email Sending/Worker 出站邮件。两者都不能凭空给 `workers.dev` 生成邮箱。

为什么各部件长这样（给 agent 的解释，代码里有对应注释）：
- **CORS**：页面在 `xxx.pages.dev`、接口在 `xxx.workers.dev`，是两个域名，浏览器跨域要先"预检"——不回 CORS 头，表单必挂。
- **honeypot**：一个真人看不见的输入框，机器人会傻乎乎填上——零成本挡掉一大半垃圾，且对真人零打扰。
- **Turnstile**：Cloudflare 的免费人机验证，挡剩下的高级机器人。代码里做成"配了才启用"，先跑通再加。

#### Worker 代码（完整可用，现代 ES module 格式）

`wrangler.jsonc`（D1 绑定那段由 `d1 create` 自动写入，见 B 部分；没有 D1 也能先跑）：

```jsonc
{
  "name": "contact-form",
  "main": "src/index.js",
  "compatibility_date": "2026-07-11",
  "d1_databases": [
    { "binding": "DB", "database_name": "site-db", "database_id": "<d1 create 输出的 id>" }
  ]
}
```

`src/index.js`：

```js
// 联系表单接收器：只处理 POST，其余一律拒绝。
// 上线后把 ALLOWED_ORIGIN 改成你的站点地址（如 "https://xxx.pages.dev"），
// 调试期可先用 "*"。
const ALLOWED_ORIGIN = "*";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...CORS_HEADERS },
  });
}

export default {
  async fetch(request, env) {
    // 浏览器跨域预检
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }
    if (request.method !== "POST") {
      return json({ ok: false, error: "Method not allowed" }, 405);
    }

    let form;
    try {
      form = await request.formData();
    } catch {
      return json({ ok: false, error: "Bad request" }, 400);
    }

    // 1) honeypot：真人看不见 website 字段，填了就是机器人——装作成功，静默丢弃
    if (form.get("website")) {
      return json({ ok: true });
    }

    // 2) 取值 + 限长（防恶意超长内容撑爆数据库）
    const name = (form.get("name") || "").toString().trim().slice(0, 100);
    const contact = (form.get("contact") || "").toString().trim().slice(0, 200);
    const message = (form.get("message") || "").toString().trim().slice(0, 2000);
    if (!name || !contact) {
      return json({ ok: false, error: "请留下称呼和联系方式" }, 400);
    }

    // 3) Turnstile 服务端校验：配置了 TURNSTILE_SECRET_KEY 才启用
    //   （端点与字段名以 Turnstile 官方文档实时为准）
    if (env.TURNSTILE_SECRET_KEY) {
      const res = await fetch(
        "https://challenges.cloudflare.com/turnstile/v0/siteverify",
        {
          method: "POST",
          body: new URLSearchParams({
            secret: env.TURNSTILE_SECRET_KEY,
            response: form.get("cf-turnstile-response") || "",
            remoteip: request.headers.get("CF-Connecting-IP") || "",
          }),
        }
      );
      const outcome = await res.json();
      if (!outcome.success) {
        return json({ ok: false, error: "人机验证未通过，请重试" }, 403);
      }
    }

    // 4) 存 D1（绑定了 DB 才写库；没绑定时也能先跑通链路）
    if (env.DB) {
      await env.DB.prepare(
        "INSERT INTO messages (name, contact, message, created_at) VALUES (?1, ?2, ?3, datetime('now'))"
      ).bind(name, contact, message).run();
    }

    return json({ ok: true });
  },
};
```

messages 建表语句（存进 `schema.sql` 后按 B 部分流程执行）：

```sql
CREATE TABLE IF NOT EXISTS messages (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  name       TEXT NOT NULL,
  contact    TEXT NOT NULL,
  message    TEXT,
  created_at TEXT NOT NULL
);
```

#### Turnstile 集成要点

- 免费额度：20 widgets/账户、10 hostnames/widget、**挑战次数不限**、全部 widget 类型可用；**站点不必接入 CF CDN**——静态站托管在哪都能用。
- 开通（用户手机操作，约 2 分钟）：dashboard 左侧菜单 **Turnstile** > **Add widget**，填站点域名，得到两把钥匙——**Site Key**（放前端，公开无妨）和 **Secret Key**（放 Worker 密钥，**绝不写进代码或前端**）。
- 模式 A 设密钥：`npx wrangler secret put TURNSTILE_SECRET_KEY`（提示时粘贴值）。
- 模式 B 设密钥：Worker 的设置页找 Variables / Secrets 添加（入口名以面板实际显示为准）。
- 上面的代码没配密钥时自动跳过校验——先靠 honeypot 跑通，垃圾多了再开 Turnstile。

#### 前端 form 片段（贴进页面的 contact 模块）

```html
<!-- module:contact start -->
<form id="contact-form">
  <input name="name" placeholder="怎么称呼您" required>
  <input name="contact" placeholder="手机号或微信" required>
  <textarea name="message" placeholder="想咨询什么（选填）"></textarea>
  <!-- honeypot：真人看不见；机器人会填 -->
  <input name="website" tabindex="-1" autocomplete="off" aria-hidden="true"
         style="position:absolute;left:-9999px">
  <!-- 启用 Turnstile 时取消注释，并在 </body> 前加载
       <script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>
  <div class="cf-turnstile" data-sitekey="替换成你的-Site-Key"></div> -->
  <button type="submit">发送</button>
  <p id="form-tip" role="status"></p>
</form>
<script>
document.getElementById("contact-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const tip = document.getElementById("form-tip");
  tip.textContent = "发送中…";
  try {
    // 替换成你的 Worker 地址：https://<worker 名>.<账户子域>.workers.dev
    const res = await fetch("https://contact-form.你的子域.workers.dev/", {
      method: "POST",
      body: new FormData(e.target),
    });
    const data = await res.json();
    tip.textContent = data.ok ? "已收到，我们会尽快联系您。" : (data.error || "发送失败，请稍后再试。");
    if (data.ok) e.target.reset();
  } catch {
    tip.textContent = "网络异常，请稍后再试，或直接打电话联系我们。";
  }
});
</script>
<!-- module:contact end -->
```

#### 模式 B 怎么部署这个 Worker（手机 dashboard，约 5 分钟）

1. **Workers & Pages** > **Create application** > **Start with Hello World!** > **Get started**
2. 起名（如 `contact-form`，只能字母数字和 `-`，不超过 63 字符）> **Deploy**
3. 打开这个 Worker > **Edit code**（`</>` 图标）> 全选删掉示例 > 粘贴上面的 `src/index.js` 内容 > **Save**
4. 要接 D1 的话：Worker 的 **Bindings** 标签页手动添加 D1 绑定，变量名填 `DB`（dashboard 建的 Worker 不会自动有绑定）

### 方案 2（模式 B 无后端 / 极简）：mailto 或第三方表单

| 做法 | 好处 | 代价 |
|---|---|---|
| `<a href="mailto:你@邮箱?subject=网站咨询">邮件咨询</a>` | 零后端、零配置、纯静态 | 点击会跳出网页打开邮件 App，手机体验割裂；客人没配邮箱就发不了；垃圾邮件无防护 |
| 第三方表单托管（`<form action>` 指到对方地址） | 不写代码、自带后台 | 数据存在第三方；免费层通常有配额/带对方品牌；以后想换要改前端 |

建议话术（用自己的话说）：「先用 mailto 上线也行，哪天想要正经表单，加一个免费 Worker 就好，页面不用大改。」

---

## B · D1 数据库

**什么时候需要**：在线预约、留言板、任何"老板日后要翻记录"的数据（对应 02 决策树第 3 层）。只是收咨询转发一下的，A 部分的表单就够。

### 模式 A：三条命令走完

```bash
npx wrangler d1 create site-db
# 输出 database_id，并提示是否把 d1_databases 绑定写入 wrangler.jsonc —— 选 Yes

npx wrangler d1 execute site-db --remote --file=./schema.sql
# 在"线上"数据库建表；不加 --remote 只会动本地副本！

npx wrangler deploy
```

> **最大的坑，先读三遍：`wrangler d1 execute` 默认只作用于本地副本。**
> 忘加 `--remote` 的经典症状：本地测试一切正常，线上表单一提交就报错，或者"本地有数据、线上是空的"。凡是要动线上库的 execute，一律带 `--remote`。

两个配套注意：
- 绑定必须存在于 `wrangler.jsonc`（`d1 create` 时选 Yes 自动写入；手动写参考 A 部分的 jsonc 示例）。
- **dashboard 上建的 Worker 不会自动有绑定**：模式 B 用户要在 Worker 的 **Bindings** 标签页手动加 D1 绑定，变量名与代码一致（本文用 `DB`）。

### 最小 schema.sql（一张预约表）

```sql
CREATE TABLE IF NOT EXISTS bookings (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  name       TEXT NOT NULL,            -- 称呼
  contact    TEXT NOT NULL,            -- 手机/微信
  service    TEXT,                     -- 预约什么（试听课/理疗/桌位…）
  slot       TEXT,                     -- 想要的时间，先存文本，别做日历
  note       TEXT,                     -- 备注
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
```

Worker 里的写入把 A 部分示例的表名/字段改成 bookings 即可。老板看数据（模式 A）：

```bash
npx wrangler d1 execute site-db --remote \
  --command "SELECT * FROM bookings ORDER BY id DESC LIMIT 20"
```

模式 B 看数据：dashboard 打开 D1 里的这个库直接浏览表内容（入口一般在存储/数据库分区，名称以面板实际显示为准）。

### 免费额度回顾（给用户讲的直觉换算）

- 每天 5,000,000 行读、100,000 行写；账户共 5 GB，单库 500 MB，可建 10 个库。
- 换算成人话：**一天 100 个预约只用掉写额度的 0.1%**；就算每天 1,000 个访客、每人触发 10 次查询，也只是读额度的 0.2%；一条预约几百字节，单库 500 MB 能存上百万条——**小生意用好几年都碰不到边**。
- 每次 Worker 调用最多 50 次 D1 查询（免费层），正常写法（一次请求一两条 SQL）远碰不到。

---

## C · KV 与 R2（一句话判断要不要）

### KV：适合"读多写少"，不适合频繁写

- 适合：全站配置开关、缓存一段远程数据——这类"改一次、读千次"。
- 不适合：**计数器、评论、点赞**。原因就一个数字：免费**写入只有 1,000/天**（删/列也各 1,000/天，读 100,000/天，存储 1 GB），一次访问一次写的用法热门页一天就超，超限直接报错。要频繁写 → 用 D1（写额度 100,000/天，是 KV 的 100 倍）。
- 本 skill 的默认方案里不含 KV；用户主动要求再引入。

### R2：只在两种情况下才需要

1. 单个文件超过 25 MiB（静态资产单文件上限），比如视频、原始素材、大 PDF；
2. 图片/文件总量大到静态托管放不下（20,000 files/版本之外还多）。

- 免费额度：10 GB-月存储、写类操作 1,000,000/月、读类 10,000,000/月、**出站流量永久免费**。
- **必须提前告知用户的一点：开通 R2 要绑定支付方式**（官方要求先完成 R2 订阅的 checkout 才能用、才能建 R2 的 API token）。免费额度内不扣费；手机可用 Apple Pay / Google Pay（也支持 Visa/Mastercard/PayPal 等）。**不开 R2 完全不影响** Workers/Pages/D1/KV。
- 先别急着开：**图片压成 WebP 通常就能避开 R2**（几 MB 的照片压到 200 KB 内），视频传视频平台嵌链接。真的要开，让用户自己在 dashboard 完成绑卡（agent 不代操作支付）。
- 若用户已确认需要 R2：把开通 R2 放在阶段 6 token ceremony 的第一步；开通后，在同一把部署 Custom Token 加 **Workers R2 Storage Write**，再用 Wrangler 创建 bucket。不要先建 Workers token、部署到一半才另要 R2 token。用于 S3 客户端的 R2 Access Key/Secret 是另一类凭证，只有方案真的需要 S3 API 时才单独创建。

---

## D · 域名（阶段 8，第 8/8 步，可选）

### 默认话术：先不买

用户没主动问就不提；问了先说（用自己的话说）：「免费子域 `xxx.pages.dev` / `xxx.workers.dev` 完全能用，先跑起来，什么时候都能升级，内容不用动。」

**什么时候才值得买**（三个场景，占其一再买）：
1. 域名要印在名片、门店、包装上（子域名印出来不体面也难念）；
2. 要投广告（自有域名更可信、好记）；
3. 想要 `hello@自己域名` 的邮箱（见 E 部分）。

### 买新域名：Cloudflare Registrar（手机操作，约 10 分钟）

前提：账户邮箱已验证（没验证买不了，回读 `01-signup-and-token.md`）。价格：**at-cost 平价无加价**，.com ≈ **$10.44/年**（注册与续费同价；以购买页面实时显示的价格为准）。

1. 手机浏览器登录 dash.cloudflare.com（约 1 分钟）
2. 进入 **Register domains** 页，搜索想要的名字
3. 看中后点 **Purchase**，选年限
4. 填联系人信息——**电话号码必填**，且只能填 ASCII 英文字符（中文地址写拼音）
5. 选支付方式（手机可用 Apple Pay / Google Pay），确认金额，点 **Complete purchase**
6. 之后盯一下邮箱：ICANN 会发注册人验证邮件，**不点确认域名会被 hold、停止解析**

两个限制提前说：Registrar 买的域名**强制使用 Cloudflare nameservers**（不能指到别家 DNS）；不支持中文域名（IDN）。

### 已有域名怎么接入（关键：Pages 和 Workers 规则不同）

| 场景 | Pages 项目 | Worker（含 Workers Static Assets 站） |
|---|---|---|
| 绑 apex 根域（`example.com`） | 必须把整个域名作为 zone 接入 CF（去注册商改 NS） | 同样必须整域接入 CF zone |
| 绑子域（`www.example.com`） | **可以不搬家**：域名留在原注册商，加一条 CNAME 指向 `<项目>.pages.dev`——但**必须先在 Pages 面板添加**（见下） | 不行，没有外部 CNAME 这条路，**必须整域接入本账户的 CF zone** |
| 面板路径 | 项目 > **Custom domains** > **Set up a domain** | Worker > **Settings** > **Domains & Routes** > **Add** > **Custom Domain** |

一句话区别：**Pages 允许"域名留在别家、只 CNAME 一个子域"；Workers 必须整个域名住进你的 Cloudflare 账户。** 用户已有域名又不想改 NS 时，静态站选 Pages 是唯一免搬家路径。

**Pages 绑子域的正确顺序（约 5 分钟，顺序错了就是 522）：**

1. 打开 Pages 项目 > **Custom domains** > **Set up a domain**
2. 输入子域（如 `www.example.com`），按面板提示完成添加
3. **然后**才去原注册商的 DNS 后台，加 CNAME：`www` → `<项目名>.pages.dev`
4. 等生效后手机访问 `www.example.com` 验证

> **522 大坑**：跳过第 1–2 步、直接在注册商加 CNAME 指向 pages.dev，打开就是 **Error 522**。Cloudflare 只接待"在面板里登记过"的自定义域。遇到 522 先回面板检查 Custom domains 里有没有这条记录。

**Pages 绑 apex / Workers 绑任意域（要整域接入，约 15 分钟 + NS 生效等待）：**

1. dashboard 首页 **Add a site**（把域名作为 zone 加入，选 Free 计划）
2. 按提示到原注册商处，把 nameservers 改成 Cloudflare 给的两个 NS 地址
3. 等 zone 状态变为 Active（生效时间以面板提示为准）
4. Pages：项目 > **Custom domains** > **Set up a domain** 输入根域；Workers：Worker > **Settings** > **Domains & Routes** > **Add** > **Custom Domain** 输入域名——DNS 记录和 HTTPS 证书都会自动配好
5. 手机访问域名验证，顺手检查 `https://` 小锁正常

---

## E · 可选加餐 · Email Routing（免费企业邮箱平替）

做什么：把发到 `hello@你的域名` 的邮件**免费、不限量**转发到你现在的个人邮箱（Gmail/QQ/iCloud 都行）——不用买邮箱服务，名片上就能印自己域名的邮箱。

前提与限制（一次说清）：
- 域名必须已作为 zone 接入 Cloudflare（Registrar 买的天然满足；D 部分"CNAME 子域不搬家"方式**不**满足——那种情况没有 zone）。
- **目的邮箱要先验证**：添加后 Cloudflare 发确认邮件到你的个人邮箱，点了才生效。
- 额度：每个域 200 条转发规则、每账户 200 个已验证目的地址、单封邮件 ≤25 MiB——个人和小生意远用不完。
- 反向提醒：这是“收”。表单通知或订单确认属于 Email Sending；当前 Cloudflare 文档将其列为 Workers Paid 功能，且发件域必须已接入 Email Service。不要把 Email Routing 当作免费出站发信替代。

手机路径（约 5 分钟；产品已并入 Email Service，入口名以面板实际显示为准）：

1. dashboard 选中你的域名（zone）> 左侧菜单 **Email**
2. 添加目的地址（你的个人邮箱）> 去个人邮箱**点验证邮件**
3. 创建路由规则：`hello@你的域名` → 转发到刚验证的邮箱（也可建 catch-all 全收）
4. 按面板提示确认启用所需的 DNS（MX 等）记录
5. 从别的邮箱发一封测试信到 `hello@你的域名`，收到即成功——记得恭喜用户，这是全流程最后一步
