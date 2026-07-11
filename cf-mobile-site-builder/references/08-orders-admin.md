# 08 · 自营下单与管理员后台

> **什么时候读我**：用户选择“网站自己收订单”时，在阶段 3 确认方案后、阶段 4 写代码前完整阅读。仅跳转第三方下单平台时不要读。

## 目标与边界

交付一个公开点单页和受保护的 `/admin` 后台。后台第一版只做：登录、订单列表、订单详情、订单状态更新。**不做**在线支付、员工账号、多店、多角色、通用数据库管理或顾客账户，除非用户另行确认。

## 认证模式：先按"有没有自有域名"分叉，再选密码或 OTP

**⚠️ 前置硬约束（决定用哪种，不是偏好问题）**：Cloudflare Access 自托管应用只能保护**你自己 zone（已接入 Cloudflare 的域名）下的主机名**。免费的 `workers.dev` / `pages.dev` 子域属于 Cloudflare 的 zone、不是你的——**在这些子域上无法创建 Access 应用，邮箱 OTP 模式物理上用不了**。别在没有自有域名时尝试建 Access 应用：API 会失败、用户会卡死。

| 站点当前状态 | 能用的后台保护 | 默认选择 |
|---|---|---|
| 还在免费子域（`*.workers.dev` / `*.pages.dev`，没接自有域名）——**绝大多数第一版** | 只能 **密码模式**（Worker 内置认证） | **密码模式**（此阶段唯一可行，不是"备选"） |
| 已接入自有域名（阶段 8 之后，域名作为 zone 在你账户里） | Access 邮箱 OTP ✅ 或 密码模式 | **Access 邮箱 OTP**（无密码可记、更省心） |

本 skill "域名放最后" 的路线下，**大部分用户上线时都在 workers.dev → 默认就是密码模式**；等阶段 8 接了自有域名，才可升级成 Access OTP（只改 Access 配置，不必改网站代码）。

### 两种模式对照

| 模式 | 何时使用 | 用户体验 |
|---|---|---|
| **初始密码 + 首次强制改密** | 站点在免费子域（默认场景），或用户明确要本地密码 | 用临时初始密码登录 → 立即改成自己的密码 |
| **Cloudflare Access 邮箱一次性验证码** | **仅当站点已接入自有域名** | 打开 `/admin` → 输入指定邮箱 → 收到 10 分钟单次验证码 → 登录；无密码要记 |

Access OTP 仅在有自有域名时可用：默认管理员邮箱使用 Cloudflare 注册邮箱（用户可改为另一指定邮箱）；Access policy 必须只允许这个**精确邮箱**，绝不使用 `Everyone` 或 `All valid emails`。若账户尚未建立 Zero Trust organization，agent 先尝试 API，无法创建时再请用户在 dashboard 建一次组织。

## 必做数据模型

```sql
-- 密码模式（免费子域默认）需要 admins/admin_sessions；仅有自有域名走 Access OTP 时不建这两张表。
CREATE TABLE IF NOT EXISTS admins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  must_change_password INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS admin_sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (admin_id) REFERENCES admins(id)
);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  fulfillment TEXT NOT NULL DEFAULT 'pickup',
  items_json TEXT NOT NULL,
  note TEXT,
  status TEXT NOT NULL DEFAULT 'new'
    CHECK (status IN ('new','confirmed','preparing','ready','completed','cancelled')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS orders_status_created_idx ON orders(status, created_at DESC);
CREATE INDEX IF NOT EXISTS admin_sessions_expiry_idx ON admin_sessions(expires_at);
```

订单号用 `crypto.randomUUID()`；金额、SKU、数量放在 `items_json`，服务器根据自己的菜单价格表重新计算总价，绝不相信浏览器提交的金额或状态。

## 有自有域名时：Cloudflare Access 邮箱 OTP

> 仅当站点已接入自有域名（zone 在你账户里）时才走本节。站点还在 `workers.dev` / `pages.dev` 上时**跳过整节**，用下面的密码模式——Access 应用在免费子域上建不出来。

1. 通过 API 创建或复用 One-time PIN identity provider，并创建 self-hosted Access application，路径只保护 `https://<site>/admin*` 和 `https://<site>/api/admin/*`。
2. 创建一条 Allow policy：`Emails = <管理员邮箱>`。不要用“所有有效邮箱”或整个邮件域，除非用户明确要求多个管理员。
3. Worker 不保存管理员密码或 session；所有 admin 路由只在 Access 成功认证后可达。对敏感管理员 API，校验 Access JWT/身份断言中的邮箱仍等于允许邮箱，前端隐藏按钮不算鉴权。
4. 用户每次需要登录时只从邮箱拿一次性验证码；OTP 单次使用、10 分钟失效。更换管理员时更新 Access policy，不需要改网站代码。

## 免费子域默认：初始密码与首次登录

站点在 `workers.dev` / `pages.dev` 上时**这是唯一可行路径**，直接走本节（Access OTP 在免费子域用不了）；有自有域名而用户仍偏好本地密码时也走这里。反过来，站点已在自有域名上、用户只想要邮箱 OTP 时，走上一节、不建密码相关的表和页面。

1. 部署前让用户二选一：用户自定初始密码，或 agent 生成 20+ 字符随机临时密码并只显示一次。
2. 初始密码仅通过 Worker secret `ADMIN_INITIAL_PASSWORD` 传入；不得写进代码、D1 明文、静态文件、git、日志或交付说明。
3. 第一次认证前若没有 `admins` 记录，Worker 用 secret 创建唯一 admin：随机 16+ 字节 salt，Web Crypto PBKDF2-HMAC-SHA-256、600,000 iterations 生成 hash，`must_change_password=1`。
4. 首次登录成功只允许访问 `/admin/change-password`；改密成功后写入新 salt/hash、将 `must_change_password=0`，撤销现有 session，并删除 `ADMIN_INITIAL_PASSWORD` secret。
5. 管理员后续改密同样要求旧密码、新密码确认，并撤销所有旧 session。

PBKDF2-HMAC-SHA-256 600,000 次是 OWASP 给 PBKDF2 的当前推荐基线；每个密码必须有独立随机 salt。不要用一次 SHA-256、可逆加密或明文。

## 密码模式的会话与路由

- 登录成功生成至少 32 随机字节 session token；只把 token 的 SHA-256 hash 存入 D1。
- 返回 Cookie：`__Host-admin_session=<raw token>; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=28800`。原始 token 只在响应 Cookie 内出现一次。
- 每个 `/admin` 页面和 `/api/admin/*` 请求都查 session、检查过期，并在 `must_change_password=1` 时只允许改密和退出。
- `/admin/login`、订单提交和改密接口做基础速率限制；没有 KV 时，至少对失败登录加固定延迟、统一错误信息，并在代码注释里标明可升级为 Turnstile/KV。
- 所有写接口只接受 `POST`/`PATCH`，检查同源 `Origin`；管理员 cookie 不跨域。页面与 API 同域部署，避免 CORS + credentials 复杂度。
- 登出时删除 D1 session，并通过 `Max-Age=0` 清除 Cookie。

## 管理员界面

- Access OTP 模式：`/admin` 先由 Access 拦截，页面只展示订单界面；不生成登录、改密、`admins` 或 `admin_sessions` 页面。
- 密码模式：`/admin/login` 不透露“用户名不存在”还是“密码错误”；`/admin/change-password` 首次强制显示，新密码至少 12 字符，显示确认框。
- `/admin`：按状态筛选，默认最新订单在前；每页 25 条；展示订单号、时间、顾客、电话、商品、备注、状态。
- 每条订单只允许状态按 `new → confirmed → preparing → ready → completed` 推进，另可取消；服务端校验转移规则。
- 手机优先；操作按钮最小 44px；公开页面绝不暴露 `/admin` 的账号、session、D1 ID 或订单数据。

## 部署与验收

1. 用 `--remote` 创建/迁移 D1 schema。
2. 密码模式（免费子域默认）：用 Worker secret 设置 `ADMIN_INITIAL_PASSWORD`；临时密码登录后确认强制改密；改密后删除 secret，旧密码失效、新密码可登录。
3. 仅有自有域名走 Access OTP 时：创建 One-time PIN provider + 精确邮箱 Allow policy；验证指定邮箱能收验证码，未授权邮箱收不到；未登录访问 `/admin` 被 Access 拦截。
4. 从公开点单页提交一笔测试订单，确认后台可见且可改状态；清理测试订单。
5. 确认无认证状态访问 `/admin` 或 `/api/admin/orders` 不返回订单 JSON。

## 权限卡

自营下单默认需要同一把 Custom Token：**Workers Scripts – Edit** + **D1 – Edit**。若产品图用 R2，再加 **Workers R2 Storage Write**。

**仅当站点已接入自有域名、走 Access OTP** 且由 agent 代配置时，再加：**Access: Organizations, Identity Providers, and Groups Write** + **Access: Apps and Policies Write**。它们只用于创建/更新这一个后台保护策略；不需要账户密码、付款权限或全员邮箱白名单。**免费子域的密码模式不需要任何 Access 权限**，一把 Workers Scripts + D1 的 token 即可。
