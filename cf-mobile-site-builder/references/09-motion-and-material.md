# 09 · 质感与动效 —— 玻璃、层次、阻尼

**默认不读这份。** 静态展示站做到 04 的标准就已经干净好看了。只有以下情况才读：

- 用户说「再高级一点」「有质感一点」「太素了」「像模板」；
- 用户见过 iOS 26 的液态玻璃、或指名要毛玻璃 / 玻璃拟态 / 滚动特效；
- 你已经交付过一版，用户说好看但「差点意思」。

读之前先记住一句：**这份文件里的每一条都有代价，代价是手机的帧率。** 下面所有做法都按"效果 ÷ 代价"排过序，第 0 档永远先上，第 1 档要用户明确要才上，第 2 档不做。

---

## 1. 三条铁律

1. **质感也是 token。** 玻璃的面、边、投影、颗粒全部定义在 `:root`，模块只引用变量。换主题时质感跟着换，不会冒出写死的 `rgba(255,255,255,.6)`。04 的「除 `:root` 外不允许任何色值字面量」这条，对质感同样成立。
2. **动效分档，默认第 0 档。** 第 0 档零 JS，任何设备都跑得动；第 1 档是一小段有预算的 JS，只在用户明确要"滑动有高级感"时加；第 2 档（轮播库、视差插件、滚动劫持）一律不做。
3. **动效必须能自己退场。** `prefers-reduced-motion` 必须覆盖；第 1 档还要自带掉帧监测，跑不动就自动关掉（§6）。做不到自动退场的效果，宁可不做——卡顿比朴素难看得多。

---

## 2. 为什么"半透明"不等于玻璃

把卡片调成半透明再加个模糊，出来的是**一块灰雾**，浅色主题下看不见、暗色主题下发黑。真正读起来像玻璃的是四件东西，缺一不可：

| 要素 | 作用 | token |
|---|---|---|
| **面（face）** | 一道自上而下的受光渐变，模拟光打在玻璃面上 | `--glass-face` |
| **体（body）** | 一层**比身下的底色更亮**的本体色——玻璃是有厚度的，不是洞 | `--glass-body` |
| **边（edge）** | 顶边和侧边一条亮线、底边一条暗线。这是"厚度"的唯一来源 | `--glass-edge` |
| **颗粒（grain）** | 一张平铺的噪点。磨砂玻璃和普通模糊的区别就在这一层 | `--glass-grain` |

投影再补一刀：**阴影用主题色染，不要用黑色**。黑影让任何配色都显脏。

```css
:root {
  /* 浅色主题 */
  --glass-face: linear-gradient(177deg, rgba(255,255,255,.5), rgba(255,255,255,.14) 58%, rgba(255,255,255,.26));
  --glass-body: color-mix(in srgb, var(--color-surface) 82%, transparent);
  --glass-edge:
    inset 0 1px 0 rgba(255,255,255,.95),
    inset 1px 0 0 rgba(255,255,255,.55),
    inset -1px 0 0 rgba(255,255,255,.35),
    inset 0 -1px 0 color-mix(in srgb, var(--color-ink) 10%, transparent);
  --glass-drop:
    0 20px 48px -18px color-mix(in srgb, var(--color-primary) 34%, transparent),
    0 6px 16px -10px color-mix(in srgb, var(--color-ink) 24%, transparent);
  --glass-grain: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='140' height='140' filter='url(%23g)' opacity='.06'/%3E%3C/svg%3E");
}

.card {
  background-image: var(--glass-grain), var(--glass-face);
  background-color: var(--glass-body);
  background-size: 140px 140px, auto;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-card);
  box-shadow: var(--glass-edge), var(--glass-drop);
}
```

暗色主题（Bold-dark）把 face 的白色降到 `.12/.04/.08`、body 换成比 paper 亮一档的 surface、edge 顶边 `rgba(255,255,255,.28)`、底边 `rgba(0,0,0,.4)`。**暗色玻璃的要点是"比背景亮"，不是"更透"**——透到底就是个黑洞。

**这一整套是零 JS、零请求的。** 上面的噪点是内联 data URI，不发网络请求。

---

## 3. backdrop-filter：最贵的一行 CSS

`backdrop-filter: blur()` 是**每个元素每一帧重算一次**整片背景模糊。一屏十几个模糊卡片，滚动时就是每帧十几次全屏模糊——中低端安卓和几年前的 iPhone 会肉眼可见地掉帧。

**硬上限：整站最多 2 个元素带 backdrop-filter**，且必须是吸顶/吸底的固定元素（导航栏、底部行动条）。卡片、列表项、图标、标签一律不许带。

```css
/* 允许：一条吸顶导航 */
.topbar {
  position: sticky; top: 0;
  background-color: color-mix(in srgb, var(--color-paper) 42%, transparent);
  background-image: var(--glass-grain), var(--glass-face);
  -webkit-backdrop-filter: blur(34px) saturate(200%);
  backdrop-filter: blur(34px) saturate(200%);
  box-shadow: var(--glass-edge);
}
/* 老 WebView 没有背景模糊时，退回不透明，保证可读 */
@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .topbar { background-color: var(--color-paper); }
}
```

卡片不带模糊，靠 §2 的四件套照样"像玻璃"——因为玻璃感主要来自**受光边 + 颗粒 + 染色投影**，模糊只是锦上添花。

**绝不要让模糊参数随滚动变化**（比如把 `saturate()` 绑到滚动进度）：那等于每帧让所有模糊全部失效重算，是最容易写出来的卡顿源。

---

## 4. 卡片必须带主题色（白卡片的陷阱）

如果每套主题的 `surface` 都是 `#FFFFFF`，那么不管用户选哪套主题，**卡片永远是白的**，只有按钮颜色变一变——用户的评价会是"六套主题看着都一样"。

规则：**paper 加深一档，surface 保留最亮但带同色系微染**。两者拉开 3–6% 的明度差，卡片才"浮"在页面上，主题色也才透得出来。03 的主题库已按这条重算过值，直接用即可；自定义配色时也照这条办。

---

## 5. 动效第 0 档（默认，零 JS）

这一档任何设备都跑得动，且对 SEO/GEO 无害（内容始终在 HTML 里）。

**5.1 过渡三件套**——只动 `transform` 和 `opacity`，不动 `width/height/top/left`（那些会触发重排）：

```css
.card { transition: transform .25s ease, box-shadow .3s ease; }
.card:hover { transform: translateY(-2px); box-shadow: var(--glass-edge), var(--glass-drop); }
.btn:active { transform: scale(.97); }
```

**5.2 滚动出场（纯 CSS，新浏览器）**——`animation-timeline: view()` 由浏览器在合成线程跑，比任何 JS 方案都省电；老浏览器直接看到最终状态，不会白屏：

```css
@supports (animation-timeline: view()) {
  @media (prefers-reduced-motion: no-preference) {
    .reveal {
      animation: reveal-in linear both;
      animation-timeline: view();
      animation-range: entry 8% cover 28%;
    }
    @keyframes reveal-in {
      from { opacity: 0; transform: translateY(18px) scale(.985); }
      to   { opacity: 1; transform: none; }
    }
  }
}
```

**5.3 一定要写的覆盖**（04 §6 已有，这里再强调一次）：

```css
@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }
  *, *::before, *::after { animation-duration: .01ms !important; transition-duration: .01ms !important; }
}
```

---

## 6. 动效第 1 档（阻尼与呼吸，≤35 行 JS，需用户明确要）

用户说「滑动的时候想要那种跟手的、有重量的感觉」时才加。原理：**用滚动速度驱动一个重阻尼弹簧**，内容比手指慢半拍，停手后自己归位；同时让区块经过屏幕中段时放大到 1、离开时缩到 0.9 并淡出——"呼吸"。

```html
<script>
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const blocks = [...document.querySelectorAll('[data-breathe]')];
  if (still || !blocks.length) return;

  let boxes = [], flow = 0, last = 0, frame = 0, prev = scrollY, slow = 0, seen = 0, formFocus = false;
  const measure = () => { boxes = blocks.map((el, i) => ({ el, i, top: el.getBoundingClientRect().top + scrollY, h: el.offsetHeight, last: '' })); };

  const paint = () => {
    frame = 0;
    const now = performance.now(), dt = last ? Math.min(80, now - last) : 16.7; last = now;
    seen++; if (dt > 32) slow++;                      // 掉帧监测
    if (seen >= 60) { if (slow / seen > .5) return quit(); seen = 0; slow = 0; }
    const v = scrollY - prev; prev = scrollY;
    flow = (flow + v * .45) * .86 ** (dt / 16.7);      // 每毫秒阻尼，任何刷新率一致
    if (Math.abs(flow) < .05) flow = 0;
    const lag = Math.max(-14, Math.min(14, flow)), mid = innerHeight / 2;
    if (!formFocus) for (const b of boxes) {
      const top = b.top - scrollY;
      if (top + b.h < -120 || top > innerHeight + 120) { if (b.last) { b.el.style.cssText = ''; b.last = ''; } continue; }
      const away = Math.min(1, Math.abs(top + b.h / 2 - mid) / mid), e = away * away * (3 - 2 * away);
      const t = `translateY(${(lag * (.55 + (b.i % 3) * .22)).toFixed(2)}px) scale(${(1 - e * .1).toFixed(3)})`;
      if (t !== b.last) { b.el.style.transform = t; b.el.style.opacity = (1 - e * .45).toFixed(2); b.last = t; }
    }
    if (flow || v) frame = requestAnimationFrame(paint); else last = 0;
  };
  const quit = () => { for (const b of boxes) b.el.style.cssText = ''; };           // 跑不动就彻底退场
  const kick = () => { if (!frame) frame = requestAnimationFrame(paint); };

  measure(); addEventListener('scroll', kick, { passive: true });
  addEventListener('resize', () => { measure(); kick(); });
  addEventListener('focusin', e => { if (e.target.closest('input,textarea,select')) { formFocus = true; quit(); } });
  addEventListener('focusout', () => { formFocus = false; kick(); });
})();
</script>
```

这段代码里的每一行都是踩过坑换来的，改之前先看 §7。它满足 04 §7 的白名单精神：**纯装饰、脚本失效页面照常完整可读**。

---

## 7. 七个坑（都是真摔过的）

1. **别用 `rotateX` 做区块倾斜。** 透视旋转后，块的上下两角会伸出自己的盒子，压在下一块上面——看起来就是"卡片重叠了"。要立体感就用 `scale` + `opacity`，并给块之间留 ≥16px 的固定间距。
2. **祖先带 `transform` 会拖走原生弹层。** 日期选择器、`<select>` 下拉在被变形的容器里会跑到屏幕外、字也画不对。解法就是上面那行 `focusin` → 暂停变形。
3. **每帧读 `getBoundingClientRect()` = 每帧强制重排。** 位置测一次缓存起来，只在 resize / 内容变化时重测；用 `scrollY` 算出当前位置。
4. **每帧改 `filter: blur()` 或整屏层的 `opacity` = 每帧重绘整屏。** 背景装饰层只准动 `transform`。
5. **降级判定不要持久化。** 掉帧是这一版代码的问题，下一版可能就不卡了；存进 localStorage 会让用户永远停在静止版。
6. **写死的浅灰字在浅色主题上会消失。** 深色起家的站尤其容易中招；还有 `color-scheme: dark` 写死在 `<input type=date>` 上——浅色主题下原生控件会用白字画在白底上，整个框看着是空的。
7. **iOS 上空的 `<input type="date">` 什么都不画。** 每个日期/时间输入框都要有可见的文字标签，空着也知道那是什么。

---

## 8. 手机上的几件小事

```css
html { -webkit-text-size-adjust: 100%; }      /* 横屏时 iOS 不乱放大字号 */
body { overscroll-behavior-y: none; }          /* 不要橡皮筋带出灰底 */
.hero { min-height: 100svh; }                  /* 用 svh/dvh，不要 100vh（地址栏会遮） */
.fixed-bottom { padding-bottom: env(safe-area-inset-bottom); }  /* 全面屏底部横条 */
input, select, textarea { font-size: 16px; }   /* <16px 时 iOS 聚焦会自动放大页面 */
```

点按目标 ≥44×44px；正文 ≥16px；320px 宽不出现横向滚动（04 已有，这里是同一条）。

---

## 9. 链接被分享进微信之后

本 skill 的用户几乎都会把网址发到微信群、朋友圈。微信内置浏览器（QQ / 微博 / 抖音 / 小红书同理）有几条限制，做静态展示站基本不受影响，但要知道：

- **不能"添加到主屏幕"**，PWA 那一套在里面不成立；
- **部分新 API 受限**（passkey、部分文件下载、部分 `display-mode` 判断）；
- **`tel:` 链接可用**——这是本 skill 最重要的转化动作，不受影响；
- **长按图片保存、右上角转发**都正常。

应对：**核心信息（电话、地址、营业时间、菜单）必须零 JS 可见**——这本来就是 04 的硬规则，所以微信里一切照常。只有当站点需要下载文件、或后续要做成可安装的 App 时，才需要提醒用户"右上角 ··· → 在浏览器中打开"。检测（只在需要时用）：

```js
const inApp = /MicroMessenger|QQ\/|Weibo|DingTalk|AlipayClient|aweme|xhsdiscover/i.test(navigator.userAgent);
```

---

## 10. 交付前补充自检（接在 04 §8 之后）

- [ ] **质感是 token**：`--glass-*` 定义在 `:root`，模块 CSS 里没有写死的 `rgba()`。
- [ ] **模糊有上限**：全文 `backdrop-filter` 出现 ≤2 处，且都在吸顶/吸底元素上；带 `@supports` 兜底。
- [ ] **卡片不是纯白**：`--color-surface` 与 `--color-paper` 有 3–6% 明度差且同色系。
- [ ] **动画只动 transform / opacity**；没有任何 `filter` 或 `width/height` 进入动画。
- [ ] **reduced-motion 覆盖存在**；第 1 档脚本带掉帧退场。
- [ ] **表单聚焦时变形暂停**（用了第 1 档才需要）。
- [ ] **真机滑一遍**：至少在一台手机上上下滑 10 秒，不掉帧、不重叠、不闪。
