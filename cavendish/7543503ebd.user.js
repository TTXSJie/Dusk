// ==UserScript==
// @name         7543503ebd
// @namespace    dusk.7543503ebd
// @version      19.10
// @match        *://*/*
// @run-at       document-start
// @noframes
// @grant        GM_xmlhttpRequest
// @grant        GM_getTab
// @grant        GM_saveTab
// @grant        window.close
// @connect      127.0.0.1
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @downloadURL  https://raw.githubusercontent.com/TTXSJie/Dusk/main/cavendish/7543503ebd.user.js
// @updateURL    https://raw.githubusercontent.com/TTXSJie/Dusk/main/cavendish/7543503ebd.user.js
// ==/UserScript==

// 由 workspace/browser_tasks/core/dusk.py 生成,别手改。
(function () {
  "use strict";
  var g = typeof globalThis !== "undefined" ? globalThis : window;
  // 真实网址:解密后逐条比对当前页;没解锁时不弹窗,只留一个「解锁」菜单命令
  var META = {"iv": "ZLtRvubRPCEtP/z0", "ct": "mOVq/PuLf+e73Stq0e3m6X83hIFyNhFdjb3T5HYAw7H3y8k1pjOUS1u3ypR+DdQ="};
  var SALT = "eTSdr31KYWD2cPZ4v8TaUA==";
  var ITER = 200000;
  var K = "k";

  function b(s) {
    return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); });
  }
  function e(u) {
    return btoa(String.fromCharCode.apply(null, new Uint8Array(u)));
  }
  async function d(r, p) {
    var k = await crypto.subtle.importKey("raw", r, "AES-GCM", false, ["decrypt"]);
    var plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b(p.iv) }, k, b(p.ct));
    return new TextDecoder().decode(plain);
  }
  function dv(w) {
    return crypto.subtle
      .importKey("raw", new TextEncoder().encode(w), "PBKDF2", false, ["deriveBits"])
      .then(function (k) {
        return crypto.subtle.deriveBits(
          { name: "PBKDF2", hash: "SHA-256", salt: b(SALT), iterations: ITER },
          k,
          256,
        );
      });
  }
  async function ask() {
    for (var i = 0; i < 2; i++) {
      var w = prompt((i ? "密码不对,再输一次。" : "") + "输入密码:");
      if (!w) return null;
      var r = await dv(w);
      try {
        var m = JSON.parse(await d(r, META));
        GM_setValue(K, e(r));
        return [r, m];
      } catch (x) {}
    }
    alert("密码不对");
    return null;
  }

  (async function () {
    var r = typeof GM_getValue === "function" ? GM_getValue(K, "") : "";
    var m = null;
    if (r) {
      try {
        r = b(r);
        m = JSON.parse(await d(r, META));
      } catch (x) {
        // 解不开就放弃这一次,不跑正文;**别删存着的密钥**。普通 http 页面没有 crypto.subtle
        // (Chrome 只在 https / localhost 下给),这里必然抛异常;头部又是 @match *://*/*,
        // 删的话打开任何一个 http 页面,几个脚本都会同时解不开、同时自删,用户就得重新输密码。
        r = null;
      }
    }
    if (!m) {
      if (typeof GM_registerMenuCommand === "function") {
        GM_registerMenuCommand("解锁", async function () {
          if (await ask()) location.reload();
        });
      }
      return;
    }
    if (!m.re.some(function (x) { return new RegExp(x).test(location.href); })) return;
    main(
      typeof GM_xmlhttpRequest !== "undefined" ? GM_xmlhttpRequest : undefined,
      typeof GM_getTab !== "undefined" ? GM_getTab : undefined,
      typeof GM_saveTab !== "undefined" ? GM_saveTab : undefined,
    );
  })();

  function main(GM_xmlhttpRequest, GM_getTab, GM_saveTab) {
    // 和 core/receiver.py 是一对,约定写在那个文件开头。改这里必须同时改那边,
    // 并把上面的 @version、下面的 VERSION、receiver.py 的 SCRIPT_VERSION 一起加一。
    //
    // 这个脚本只做固定的几件事:读标记、问本机要等什么、等、(本机要求时)往下滚动并收集条目、
    // 交页面、关标签页。
    // 本机发来的只有数据(正则、选择器、时长、条数、字样),脚本不执行发来的任何代码,也只连 127.0.0.1。
    //
    // 版本 19 只改了一处判定(2026-12-29:新闻助手读 investing.com 转载的路透 Factbox,存档里是 Cloudflare
    //   验证页、文字写着「验证成功。正在等待响应」,却按正常页交回、没读到全文):
    //   - 验证页优先于「就绪」:只要标题还是验证页(check_titles),就算等待条件已经满足(像 read_webpage
    //     那样只看 body 在不在),也不算就绪,接着等它过去;总上限照旧是 check_timeout_ms,过了还没过去
    //     就交回(ready 为 false,由本机按「验证页」放弃)。和版本 4 一样只是等:不点、不填、不改页面。
    //   - 等待、收集、点击那些规矩都没变;协议也没变。
    //
    // 版本 17 加的「报视频、音频文件的地址」(用户 2026-12-19 同意的:新闻网页里的视频要能转成文字;本机在握手里
    //   带 media 时才报,不带时和版本 16 完全一样):
    //   - 和版本 7 的资源地址是同一份东西(PerformanceObserver 看到的资源名),只是换一种挑法:不按本机给的前缀,
    //     按写死在下面的后缀(MEDIA_LIST、MEDIA_FILE:播放列表和整个的视频、音频文件;分片不报)。本机发来的
    //     只有一个 true,没有正则、没有选择器。
    //   - 只是地址:不读内容、不读请求头、不读 cookie,不拦截也不重发任何请求,不点播放、不碰播放器。页面没有
    //     自己加载过的视频(要点了才播的、在嵌入的框架里的),这里就没有。
    //   - 最多报多少个、一个地址最长多长写死在 MEDIA_CAP 里。取不取、去哪取由本机定(features/web_video.py:
    //     只取页面自己网站上的,不带登录信息),脚本仍然只连 127.0.0.1。
    //
    // 版本 16 只改了两处判定,不碰页面、不改协议(2026-12-16 X 换了网页前端,旧选择器全失效):
    //   - mayVisit:新版页面的时间链接是 <a id="…-time"> 相对时间,里面没有 <time>,也认它;
    //   - isOld:新版页面没有 <time datetime>,时间链接的 href 里是帖子编号(雪花 id,高位带发帖时刻),
    //     按它算新旧(和本机 x_feed._id_time 同一种算法)。旧页面照旧读 <time datetime>。
    //
    // 版本 13 加的「够了就停」(用户 2026-12-01:读帖子下面的回复「按需滚」):滚动收集多两种停法——页面上
    //   出现本机给的选择器匹配的元素(stop_selector);去重键不以本机给的前缀开头的条目收够了
    //   (stop_other_prefix / stop_other_count)。两样都只是数据,只会让一趟少滚几步:步数、条数、时长的
    //   上限(CAP)照旧,不因此多点、多开任何东西。
    //
    // 版本 12 加的「交回图片」(用户 2026-12-01 同意的:看网页里的图,走他的 Chrome;本机在握手里带 image
    //   时才做,不带时和版本 11 完全一样):
    //   - 在 Chrome 里直接打开一张图片的网址,Chrome 显示的是一份只有一个 <img> 的文档。只有当前文档本身
    //     就是这样一张图片(document.contentType 是 image/…,SVG 不算)时,脚本才把那一个 <img> 画到一块
    //     canvas 上、按长边等比缩小、导出成 JPEG,随页面一起交回。普通网页上一律不导出任何图——本机要了
    //     也不导出:这道检查写死在 exportImage() 里,不取决于本机发来什么。
    //   - 脚本不为此发任何请求:图是 Chrome 自己导航时加载的,和文档同源,所以导出得了;连的仍然只有
    //     127.0.0.1。不要改成脚本自己去取图,或者在普通网页里导出别的域名的图(那要么导不出,要么得
    //     放宽 @connect)。
    //   - 本机发来的只有两个数(长边、质量),没有选择器。长边最多 2000 像素、质量的范围、等图加载多久、
    //     原图和导出结果最大多大,写死在 IMAGE_CAP 里,本机给的数越不过去。
    //   - 不改页面:canvas 只在内存里,不放进文档。导出不成(浏览器不让导出、图没加载出来、太大)就不带图、
    //     带一个原因码,照常交页面、关标签页。
    //
    // 版本 11 加的「在页面上操作」(用户 2026-11-30 同意的:「用 chrome 可以翻页、点、填,但是要先告诉我是啥事
    //   才能动」;本机在握手里带 session 时才做,不带时和版本 10 完全一样):
    //   - 这是脚本会点的第三样东西,也是唯一会往输入框里填字的地方。标签页不马上关:脚本交一份「页面上有
    //     什么」(看得见的文字,加上能操作的元素各一行:第几个、是什么、上面写着什么),等本机说下一步,
    //     做完再交一份,直到本机说收掉。下一步是数据:哪一种(click 点 / fill 填 / enter 回车 / select 选 /
    //     scroll 滚 / back 后退 / look 再看一眼)、对刚交的那一份里第几个元素、填什么字。
    //   - 「先告诉用户、他同意了才动」不在这里把关,在本机(features/web_act.py:程序在聊天里问,
    //     他点了同意才把这一步发过来)。这里守的是不管本机发来什么都不做的几样,写死在下面:
    //       那一家不让自动化操作的网站上不操作(NO_OPERATE,名字不写在这里,见下面那段),停在人机验证页时不操作,只交页面;
    //       密码框、验证码、卡号这类输入框不填,里面的值也不读(mayFill);上传文件的按钮不点(mayPress);
    //       只动刚交的那一份里列出的元素(本机给的是序号,不是选择器);
    //       一趟最多几步、最多开多久、两步之间至少隔多久、一次最多填多少字(SESSION_CAP)。
    //   - 对页面的改动只有一处:要点的链接本来会开新标签页时,先把它改成在这个标签页里开(新标签页不归
    //     这一趟管)。另外在窗口上挂两个监听(pagehide / beforeunload),只为知道「页面正在换」。
    //   - 点了之后整页换成别的页面时,新页面上的脚本靠这个标签页的存储(GM_saveTab)接着做,再握手、
    //     再交一份。本机连不上(程序停了)、或者太久没等到下一步,脚本自己收掉并关标签页。
    //
    // 版本 10 改的是滚动收集的节奏(用户 2026-11-25 要的:别每一步都一模一样,像人一点;本机在 collect 里
    //   带下面这些时才变,不带时和版本 9 完全一样):
    //   - 每步停多久、滚多远在本机给的范围里每步各取一次,不再整趟一个数;偶尔(本机给的概率)停久一点。
    //   - 滚动可以用浏览器自己的平滑滚动(和人按空格、翻页键时一样),不是一下跳过去。
    //   - 点开「展开正文」之后等多久也在范围里取。
    //   - 条目背后的数据里已经有这条的全文时,不点它的「展开正文」(本机给字段路径):少点一次是一次。
    //   各项的上下限写死在 CAP 里(每步最短停顿没有变),本机给的范围越不过去。脚本对页面做的事没有多:
    //   还是读、滚、点「展开正文」、点进帖子页这几样,只是时间不再整齐划一。
    //
    // 版本 9 加的「点进帖子页看一眼」(用户 2026-11-25 同意的;本机在 collect 里带 visit 时才做):
    //   列表页上没有、网页背后的数据里也没有的两样(回复的上文、长文章的全文)只在帖子自己的页面上有。
    //   滚动收集时遇到本机要看的条目,脚本像人一样在**同一个标签页**里点它的时间链接进帖子页,等它
    //   加载、停一会儿、把帖子页那一栏的 HTML 记下来,然后 history.back() 退回列表接着往下滚。
    //   - 这是脚本会点的第二样东西,保证写死在 mayVisit() 里,不取决于本机发来什么选择器:只点已收集
    //     条目里、带着 <time>(2026-12-16 起的新版页面是 id 以 -time 结尾的 <a>)的、href 形如
    //     /用户名/status/数字 的站内链接(这条帖子自己的时间链接);
    //     不开新标签页,不拼网址,不点别的链接,互动按钮照旧一律不点。在帖子页上只是等和读:不点、不滚。
    //   - 条数、停留、间隔的上下限写死在 VISIT_CAP 里:一趟最多几条,每条至少停几秒,两次之间至少
    //     隔几十秒。点哪些由本机给的条件定(条目里有某个元素,或它背后的数据里有某个字段),都是数据。
    //   - 只要有一次不顺(点了没反应、帖子页没出来、退回来列表不在原处),这一趟就不再点,接着往下读;
    //     退不回列表就立刻停,把已经收集的交回去。点了之后整个页面重新加载(脚本会从头再跑)时,
    //     新的一趟不接着做,告诉本机这一趟断了、关掉标签页。
    //
    // 版本 8 加的「读条目背后的数据」(用户 2026-11-25 同意的;本机在握手里带 state 时才做):
    //   网页把一条帖子画出来时,手里的数据比画面上显示的多(被引用帖子的编号和正文、转帖的时刻、
    //   回复的是哪一条)。这些数据挂在页面元素上(React 给元素加的 __reactFiber$… 属性,顺着它往上
    //   几层的组件属性里)。脚本从已经在页面上的条目元素出发去读,读到的随页面一起交回本机。
    //   - 只读内存里已有的东西:不发任何请求,不点、不滚、不改页面,不读 cookie、本地存储和令牌。
    //     这是「不读页面内部状态」那一条唯一的例外,范围写死在下面 STATE_CAP、NAME、SECRET 里:
    //     只从条目元素往上找有限的几层;要找的属性名、要取的字段路径是本机发来的数据,只认字母数字
    //     下划线,名字里带 token / cookie / auth / secret / session / email / phone 等字样的一律不读;
    //     只取文字、数字、真假值,不调用任何函数。
    //   - 两种用法:探结构(只报字段名和类型,文字只报长度,不取内容)和按路径取值。
    //   - 读不到(脚本和页面不在同一个环境里时元素上看不到那个属性)只是没有这份数据,别的照常。
    //
    // 版本 7 加了两样(用户 2026-11-23 要的:帖子里的外链和视频要读得到):
    //   - 跨域名接着做。带标记打开的网址跳去了别的域名时(短链跳到新闻网站就是这样),原先靠
    //     sessionStorage 续不上,这一趟就断了。现在把这一趟另记在 Tampermonkey 给这个标签页的存储里
    //     (GM_saveTab,只跟着这一个标签页,页面上的脚本读不到),到了新域名接着做。所以没有标记的页面
    //     现在会先问一句「这个标签页有没有留着一趟」,没有就返回,别的什么都不做。
    //   - 把页面加载过的资源地址报回去(本机在握手里带 resources 时才报,只报以本机给的前缀开头的)。
    //     只是地址:用浏览器的 PerformanceObserver 看到的资源名,不读内容、不读请求头、不拦截也不改
    //     任何请求。X 的视频地址页面上不写(播放器用的是 blob:),只有这里看得到。
    //
    // 版本 4 加的「验证页多等一会儿」:页面标题里带本机给的字样(如「请稍候」)时,它是网站的人机验证页。
    //   原先到了时限就交页面、关标签页,有时验证刚过、正在跳回正常页面就被关掉了。现在停在验证页的
    //   时间不算进正常的时限,另有一个总的上限。脚本在验证页上**只是等**:不点、不填、不改页面上的
    //   任何东西,只像平时一样看页面有没有变成要等的样子;到了总上限还在验证页,就照旧把当时的页面
    //   交回去,由本机放弃这一趟。
    //
    // 版本 3 加的「边滚动边收集」(本机在握手里带 collect 时才做,不带时和版本 2 完全一样):
    //   - 它对页面做的事只有三样:读当前在页面上的条目、window.scrollBy 往下滚、点一下条目里
    //     「展开正文」的元素(版本 9 起多一样:点条目自己的时间链接进帖子页再退回来,见上)。不读 cookie 和页面内部状态(版本 8 起有一个例外,见上),不碰网络请求,
    //     不改页面内容,不挂监听。
    //   - 点击的保证写死在 mayClick() 里,不取决于本机发来什么选择器:只点已收集条目内部的按钮
    //     (<button> 或 role=button);是链接、在链接或 role=link 的容器里、里面含链接、在表单或菜单里的,一律不点
    //     (所以这一种点击点的东西不会是外链或任何链接);元素自己、它到条目之间的各层、它里面的元素,
    //     只要 data-testid 像互动按钮(回复、转帖、喜欢、书签、关注、屏蔽、举报、分享、更多菜单等,
    //     见 DENY),一律不点。每个条目最多点一次。点「展开正文」后发现网址变了(按钮把页面带去了别处)就立刻
    //     停下,不再读、不再点、不试着回去,把已收集的交回去。
    //   - 节奏和总量的上限写死在 CAP 里:每步至少停 800 毫秒,最多 400 步、400 条、10 分钟,
    //     本机要得再多也不超过。

    (function () {
      "use strict";

      const VERSION = 19;
      const KEY = "bsrun";
      const MAX_AGE_MS = 5 * 60 * 1000;
      const TOKEN = /^[A-Za-z0-9_-]{20,80}$/;

      function fromHash() {
        const m = /^#bsrun=([A-Za-z0-9_-]{20,80})\.(\d{4,5})$/.exec(location.hash || "");
        if (!m) return null;
        // 把标记从地址栏拿掉:不留在历史记录里,也不干扰用 # 做路由的网站
        try {
          history.replaceState(history.state, "", location.pathname + location.search);
        } catch (e) {}
        return { token: m[1], port: Number(m[2]), ts: Date.now() };
      }

      // 有的网站先显示一个过渡页再自动重新加载,这时地址栏里已经没有标记了,
      // 所以把这一趟记在本标签页的 sessionStorage 里,重新加载后接着做。
      function fromStorage() {
        try {
          const r = JSON.parse(sessionStorage.getItem(KEY) || "null");
          if (r && TOKEN.test(r.token) && Number.isInteger(r.port) && Date.now() - r.ts < MAX_AGE_MS) {
            return r;
          }
          sessionStorage.removeItem(KEY);
        } catch (e) {}
        return null;
      }

      function valid(r) {
        return Boolean(
          r &&
            typeof r.token === "string" &&
            TOKEN.test(r.token) &&
            Number.isInteger(r.port) &&
            r.port >= 1024 &&
            r.port <= 65535 &&
            Date.now() - r.ts < MAX_AGE_MS,
        );
      }

      // 这个标签页的存储(版本 7):换了域名 sessionStorage 就没了,它还在。只存这一趟的标记
      function saveTab(value) {
        try {
          if (typeof GM_saveTab === "function") GM_saveTab(value ? { bsrun: value } : {});
        } catch (e) {}
      }

      function forget() {
        try {
          sessionStorage.removeItem(KEY);
        } catch (e) {}
        saveTab(null);
      }

      // 点进帖子页之前留下的记号(版本 9):这次启动时它还在 = 那一下点击让整个页面重新加载了
      const AWAY = "bsrun-away";
      function takeAway() {
        try {
          const was = sessionStorage.getItem(AWAY);
          sessionStorage.removeItem(AWAY);
          return Boolean(was);
        } catch (e) {
          return false;
        }
      }

      const fresh = fromHash();
      const away = takeAway() && !fresh;
      let run = fresh || fromStorage();
      if (run && !valid(run)) run = null;
      let base = "";
      // 页面加载过的资源地址(版本 7)。只记地址,交页面时按本机给的前缀挑着报;本机没要就不报
      const loaded = [];

      // 这一趟是不是这个标签页自己的(版本 11「在页面上操作」用)。页面用脚本另开的新标签页会带着一份抄来的
      // sessionStorage,但标签页的存储(GM_saveTab)不会抄过去:靠 sessionStorage 接上的一趟,先看标签页的
      // 存储里原先有没有它,没有就是抄来的,那个标签页不归这一趟管
      let viaTab = false;
      let tabOwned = Promise.resolve(true);

      function begin() {
        base = "http://127.0.0.1:" + run.port;
        try {
          sessionStorage.setItem(KEY, JSON.stringify(run));
        } catch (e) {}
        if (!fresh && !viaTab && typeof GM_getTab === "function") {
          const mine = run;
          tabOwned = new Promise(function (resolve) {
            try {
              GM_getTab(function (tab) {
                const kept = tab && tab.bsrun;
                resolve(Boolean(kept && kept.token === mine.token));
                saveTab(mine);
              });
            } catch (e) {
              resolve(true);
              saveTab(mine);
            }
          });
        } else {
          saveTab(run);
        }
        try {
          new PerformanceObserver(function (list) {
            for (const entry of list.getEntries()) {
              if (loaded.length < 5000) loaded.push(String(entry.name || ""));
            }
          }).observe({ type: "resource", buffered: true });
        } catch (e) {}
        if (away) abandon();
        else main();
      }

      // 上一趟点进帖子页时页面整个重新加载了:收集到的都没了。不握手、不接着做,
      // 只告诉本机这一趟断了(ready 为 false,collect.stop = "reload"),照常关标签页
      async function abandon() {
        let reply = null;
        try {
          reply = await call("POST", "/page", {
            url: location.href,
            title: document.title || "",
            html: "",
            ready: false,
            elapsed_ms: 0,
            collect: { rounds: 0, items: 0, stop: "reload" },
          });
        } catch (e) {}
        finish(reply);
      }

      function finish(reply) {
        forget();
        if (reply && reply.close) {
          // 关之前把标记放回地址栏。有的标签页脚本自己关不掉(比如它是窗口里唯一的一个),
          // 留着标记,本机就能认出是哪一个,替脚本把它关掉。
          try {
            const mark = "#" + KEY + "=" + run.token + "." + run.port;
            history.replaceState(history.state, "", location.pathname + location.search + mark);
          } catch (e) {}
          window.close();
        }
      }

      function resourcesFor(want) {
        const prefixes = (want && Array.isArray(want.prefixes) ? want.prefixes : [])
          .filter(function (p) {
            return typeof p === "string" && /^https:\/\/[^\/]+\//.test(p) && p.length <= 200;
          })
          .slice(0, 10);
        if (!prefixes.length) return null;
        const out = [];
        for (const name of loaded) {
          if (out.length >= 500) break;
          const wanted = prefixes.some(function (p) {
            return name.indexOf(p) === 0;
          });
          if (wanted && out.indexOf(name) === -1) out.push(name);
        }
        return out;
      }

      // 页面加载过的视频、音频文件的地址(版本 17)。和 resourcesFor 用的是同一份 loaded,只报地址;
      // 挑哪些写死在这里(按后缀),本机只说要不要。播放列表排在前面,免得被一长串文件挤掉
      const MEDIA_CAP = { max: 60, length: 2000 };
      const MEDIA_LIST = /^https:\/\/[^\/?#@:]+\/[^?#]*\.(m3u8|mpd)(\?[^#]*)?$/i;
      const MEDIA_FILE = /^https:\/\/[^\/?#@:]+\/[^?#]*\.(mp4|m4v|mov|webm|m4a|mp3|aac)(\?[^#]*)?$/i;

      function mediaFor(want) {
        if (want !== true) return null;
        const out = [];
        for (const pattern of [MEDIA_LIST, MEDIA_FILE]) {
          for (const name of loaded) {
            if (out.length >= MEDIA_CAP.max) break;
            if (name.length <= MEDIA_CAP.length && pattern.test(name) && out.indexOf(name) === -1) out.push(name);
          }
        }
        return out;
      }

      function call(method, path, body) {
        return new Promise(function (resolve, reject) {
          GM_xmlhttpRequest({
            method: method,
            url: base + path + "?token=" + run.token + "&v=" + VERSION,
            headers: body ? { "Content-Type": "application/json" } : {},
            data: body ? JSON.stringify(body) : undefined,
            timeout: 20000,
            onload: function (r) {
              try {
                if (r.status !== 200) throw new Error("HTTP " + r.status);
                resolve(JSON.parse(r.responseText));
              } catch (e) {
                reject(e);
              }
            },
            onerror: function () {
              reject(new Error("network"));
            },
            ontimeout: function () {
              reject(new Error("timeout"));
            },
          });
        });
      }

      function sleep(ms) {
        return new Promise(function (resolve) {
          setTimeout(resolve, ms);
        });
      }

      function clamp(value, low, high, fallback) {
        const n = Number(value);
        return Number.isFinite(n) ? Math.min(high, Math.max(low, n)) : fallback;
      }

      // ── 边滚动边收集(版本 3)────────────────────────────────────────────────

      // 本机改不了的上限
      const CAP = {
        rounds: 400,
        items: 400,
        ms: 10 * 60 * 1000,
        pauseMin: 800,
        pauseMax: 10000,
        expandPause: 700, // 点开一条之后至少等多久再重新读页面
        expandPauseMax: 5000,
        longChance: 0.25, // 「偶尔停久一点」的概率最多这么大
        longMax: 20000, // 停久一点最多这么久
        hiddenPoll: 1000, // 标签页不在前台时,隔多久看一眼它回来没有
        // 一趟里为「不在前台」总共最多等这么久。不到 5 分钟:标签页在后台满 5 分钟后,
        // Chrome 把定时器压到一分钟才醒一次,那时再等就会拖过本机那头的时限
        hiddenWait: 3 * 60 * 1000,
      };
      // data-testid 里出现这些词的元素不点(X 的互动按钮:reply / retweet / unretweet / like / unlike /
      // bookmark / removeBookmark / <id>-follow / <id>-unfollow / block / mute / report / caret(更多菜单)等)
      const DENY =
        /reply|retweet|like|bookmark|follow|block|mute|report|subscribe|caret|share|grok|send|dm|menu|delete|confirm|vote/i;

      // 选择器是本机发来的数据,写错了只当没匹配到
      function all(root, selector) {
        try {
          return selector ? Array.from(root.querySelectorAll(selector)) : [];
        } catch (e) {
          return [];
        }
      }

      function first(root, selector) {
        return all(root, selector)[0] || null;
      }

      function testId(el) {
        return (el.getAttribute && el.getAttribute("data-testid")) || "";
      }

      // 这个元素能不能点。item 是它所在的已收集条目。只有这里放行的元素才会被 click()。
      function mayClick(el, item) {
        try {
          if (!el || el === item || !item.contains(el)) return false;
          // 只点按钮:普通的块(比如帖子正文)在有的网站上点一下就会跳去详情页
          const tag = String(el.tagName || "").toUpperCase();
          if (tag !== "BUTTON" && el.getAttribute("role") !== "button") return false;
          if (el.getAttribute("href")) return false;
          if (el.closest("a, form, [role='link'], [role='menuitem'], [aria-haspopup]")) return false;
          if (first(el, "a, [href]")) return false;
          for (let n = el; n && n !== item; n = n.parentElement) {
            if (DENY.test(testId(n))) return false;
          }
          return !all(el, "[data-testid]").some(function (n) {
            return DENY.test(testId(n));
          });
        } catch (e) {
          return false;
        }
      }

      function esc(text) {
        return String(text)
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/"/g, "&quot;");
      }

      // ── 读条目背后的数据(版本 8)────────────────────────────────────────────

      // 本机改不了的上限
      const STATE_CAP = {
        up: 60, // 从条目元素往上最多找这么多层
        finds: 5,
        paths: 80,
        probeItems: 30, // 最多给这么多条报结构
        probeDepth: 6,
        probeNodes: 4000, // 一条的结构最多展开这么多个对象
        chainNodes: 2000,
        keys: 120, // 一个对象最多报这么多个字段名
        text: 60000, // 一段文字最多取这么长
        each: 50, // 路径里的 * 最多展开这么多个
        rows: 20, // 不滚动收集时最多读这么多个元素
      };
      const NAME = /^[A-Za-z_][A-Za-z0-9_]{0,59}$/;
      // 名字里带这些字样的属性、字段不读,本机要了也不读
      const SECRET = /token|cookie|auth|passw|secret|session|csrf|bearer|credential|email|phone/i;
      const NEVER = ["__proto__", "constructor", "prototype"];

      function nameOk(name) {
        return typeof name === "string" && NAME.test(name) && !SECRET.test(name) && NEVER.indexOf(name) === -1;
      }

      function own(obj, key) {
        return obj !== null && typeof obj === "object" && Object.prototype.hasOwnProperty.call(obj, key);
      }

      // 本机发来的 state 是数据:不合规矩的名字和路径直接丢掉,一个能用的名字都没有就整个不做
      function stateSpec(s) {
        if (!s || typeof s !== "object") return null;
        const find = (Array.isArray(s.find) ? s.find : []).filter(nameOk).slice(0, STATE_CAP.finds);
        if (!find.length) return null;
        const paths = (Array.isArray(s.paths) ? s.paths : [])
          .filter(function (p) {
            return (
              typeof p === "string" &&
              p.length <= 200 &&
              p.split(".").every(function (seg) {
                return seg === "*" || nameOk(seg);
              })
            );
          })
          .slice(0, STATE_CAP.paths);
        return {
          find: find,
          paths: paths,
          up: clamp(s.max_up, 1, STATE_CAP.up, 40),
          probeItems: clamp(s.probe_items, 0, STATE_CAP.probeItems, 0),
          probeDepth: clamp(s.probe_depth, 1, STATE_CAP.probeDepth, 4),
          selector: typeof s.item_selector === "string" ? s.item_selector : "",
        };
      }

      // 结构:字段名和类型。文字只报长度,数字和真假值只报类型,不带内容
      function shapeOf(value, depth, budget) {
        if (value === null) return "null";
        const t = typeof value;
        if (t === "string") return "string:" + value.length;
        if (t !== "object") return t;
        const list = Array.isArray(value);
        if (depth <= 0 || budget.left <= 0) return list ? "array:" + value.length : "object";
        budget.left -= 1;
        if (list) return { "[]": value.length, of: value.length ? shapeOf(value[0], depth - 1, budget) : "empty" };
        const out = {};
        for (const key of Object.keys(value).slice(0, STATE_CAP.keys)) {
          if (SECRET.test(key)) {
            out[key] = "skipped";
            continue;
          }
          try {
            out[key] = shapeOf(value[key], depth - 1, budget);
          } catch (e) {
            out[key] = "error";
          }
        }
        return out;
      }

      // 按路径取一个值:只走对象自己的字段,只交出文字、数字、真假值和 null;* 把数组里的每一个都取一遍
      function readPath(value, segs, at) {
        if (at === segs.length) {
          if (value === null || typeof value === "boolean" || typeof value === "number") return value;
          if (typeof value === "string") return value.slice(0, STATE_CAP.text);
          return undefined;
        }
        const seg = segs[at];
        if (seg === "*") {
          if (!Array.isArray(value)) return undefined;
          return value.slice(0, STATE_CAP.each).map(function (v) {
            const got = readPath(v, segs, at + 1);
            return got === undefined ? null : got;
          });
        }
        if (!own(value, seg)) return undefined;
        return readPath(value[seg], segs, at + 1);
      }

      // info 是交回本机的统计;read(el) 返回这一条按路径取到的值(没要路径、没读到时是 null)
      function stateReader(spec) {
        const info = { asked: 0, found: 0, no_fiber: 0, not_found: 0, errors: 0, name: "", marks: null, chain: null, probe: [] };

        function locate(el) {
          let fiber = null;
          const keys = Object.keys(el);
          if (info.marks === null) {
            // 元素上有哪几种 __ 开头的属性(只留 $ 前面那截):一个都没有 = 脚本看不到页面加的属性
            info.marks = keys
              .filter(function (k) {
                return k.indexOf("__") === 0;
              })
              .map(function (k) {
                return k.split("$")[0];
              })
              .slice(0, 10);
          }
          for (const k of keys) {
            if (k.indexOf("__reactFiber$") === 0) fiber = el[k];
          }
          if (!fiber || typeof fiber !== "object") return { why: "no_fiber" };
          const chain = spec.probeItems && info.chain === null ? [] : null;
          const budget = { left: STATE_CAP.chainNodes };
          let hit = null;
          for (let i = 0; fiber && typeof fiber === "object" && i < spec.up && !hit; i += 1) {
            const props = fiber.memoizedProps;
            if (props !== null && typeof props === "object") {
              if (chain) chain.push(shapeOf(props, 2, budget));
              for (const name of spec.find) {
                if (!hit && own(props, name) && props[name] !== null && typeof props[name] === "object") {
                  hit = { data: props[name], name: name, up: i };
                }
              }
            } else if (chain) chain.push(null);
            fiber = fiber.return;
          }
          if (chain) info.chain = chain;
          return hit || { why: "not_found" };
        }

        function read(el) {
          info.asked += 1;
          try {
            const hit = locate(el);
            if (!hit.data) {
              info[hit.why] += 1;
              return null;
            }
            info.found += 1;
            info.name = hit.name;
            if (info.probe.length < spec.probeItems) {
              info.probe.push({
                up: hit.up,
                name: hit.name,
                shape: shapeOf(hit.data, spec.probeDepth, { left: STATE_CAP.probeNodes }),
              });
            }
            if (!spec.paths.length) return null;
            const out = {};
            for (const path of spec.paths) {
              const got = readPath(hit.data, path.split("."), 0);
              if (got !== undefined) out[path] = got;
            }
            return out;
          } catch (e) {
            info.errors += 1;
            return null;
          }
        }

        return { info: info, read: read };
      }

      // ── 点进帖子页看一眼(版本 9)────────────────────────────────────────────

      // 本机改不了的上限
      const VISIT_CAP = {
        max: 6, // 一趟最多点进几条
        stayMin: 5000, // 帖子页出来以后至少停这么久
        stayMax: 30000,
        gapMin: 30000, // 两次之间至少隔这么久
        navWait: 8000, // 点了之后最多等这么久,地址还没变就算没点动
        readyWait: 20000, // 地址变了之后最多等这么久,帖子页还没出来就退回去
        backWait: 15000, // 退回之后最多等这么久
        reserve: 100000, // 离总时长上限不到这么久就不再点(留够一进一退)
        html: 3000000, // 一个帖子页最多带回这么多字符
        skip: 2000,
        poll: 250,
      };
      // 帖子自己的时间链接:站内相对路径 /用户名/status/数字,后面不带别的
      const POST_PATH = /^\/[A-Za-z0-9_]{1,20}\/status\/(\d{1,25})$/;

      function visitSpec(v) {
        if (!v || typeof v !== "object" || typeof v.link_selector !== "string" || !v.link_selector) return null;
        const max = clamp(v.max_visits, 0, VISIT_CAP.max, 0);
        if (!max) return null;
        const text = function (x) {
          return typeof x === "string" ? x : "";
        };
        const stay = Array.isArray(v.stay_ms) ? v.stay_ms : [];
        const low = clamp(stay[0], VISIT_CAP.stayMin, VISIT_CAP.stayMax, 8000);
        return {
          max: max,
          link: v.link_selector,
          whenSelector: text(v.when_selector),
          notInside: text(v.not_inside),
          whenState: (Array.isArray(v.when_state) ? v.when_state : [])
            .filter(function (p) {
              return typeof p === "string" && p.length <= 200;
            })
            .slice(0, 10),
          skip: new Set(
            (Array.isArray(v.skip) ? v.skip : [])
              .filter(function (id) {
                return typeof id === "string" && /^\d{1,25}$/.test(id);
              })
              .slice(0, VISIT_CAP.skip),
          ),
          unlessEqual: (Array.isArray(v.unless_equal) ? v.unless_equal : [])
            .filter(function (p) {
              return typeof p === "string" && p.length <= 200;
            })
            .slice(0, 2),
          stayLow: low,
          stayHigh: clamp(stay[1], low, VISIT_CAP.stayMax, low),
          gap: clamp(v.gap_ms, VISIT_CAP.gapMin, 600000, 45000),
          ready: text(v.ready_selector),
          keep: text(v.keep_selector),
        };
      }

      // 这个元素是不是条目自己的时间链接。是就返回它的 href,不是返回 ""。只有这里放行的链接才会被点。
      function mayVisit(el, item) {
        try {
          if (!el || el === item || !item.contains(el)) return "";
          if (String(el.tagName || "").toUpperCase() !== "A" || el.getAttribute("target")) return "";
          const href = el.getAttribute("href") || "";
          // 旧页面时间链接里套着 <time>;2026-12-16 起的新页面是 <a id="…-time"> 相对时间,没有 <time>
          const ownTime = first(el, "time") || /-time$/.test(el.getAttribute("id") || "");
          if (!POST_PATH.test(href) || !ownTime) return "";
          for (let n = el; n && n !== item; n = n.parentElement) {
            if (DENY.test(testId(n))) return "";
          }
          return href;
        } catch (e) {
          return "";
        }
      }

      // 每隔一会儿看一眼,条件成立返回 true;到时间还不成立返回 false
      async function until(test, ms) {
        const end = Date.now() + ms;
        for (;;) {
          try {
            if (test()) return true;
          } catch (e) {}
          if (Date.now() >= end) return false;
          await sleep(VISIT_CAP.poll);
        }
      }

      // 返回 { html: 合成文档, stats: 统计 }。约定见 core/receiver.py 开头。
      // reader 给了(版本 8)就在第一次见到一条时读它背后的数据,写在合成文档里那一条的 data-bsrun-state 上
      async function collectItems(c, reader) {
        const maxItems = clamp(c.max_items, 1, CAP.items, 300);
        const maxRounds = clamp(c.max_rounds, 0, CAP.rounds, 200);
        const idleRounds = clamp(c.idle_rounds, 2, 20, 3);
        const olderCount = clamp(c.older_count, 1, 100, 5);
        const pause = clamp(c.pause_ms, CAP.pauseMin, CAP.pauseMax, 1200);
        const fraction = clamp(c.scroll_fraction, 0.2, 1, 0.8);
        // 节奏(版本 10):本机给了范围就每步在范围里取一次;没给时下面几个范围两头相等,和以前一样
        const pair = function (v) {
          return Array.isArray(v) ? v : [];
        };
        const pauseLow = clamp(pair(c.pause_range_ms)[0], CAP.pauseMin, CAP.pauseMax, pause);
        const pauseHigh = clamp(pair(c.pause_range_ms)[1], pauseLow, CAP.pauseMax, pauseLow);
        const longSpec = c.long_pause && typeof c.long_pause === "object" ? c.long_pause : {};
        const longChance = clamp(longSpec.chance, 0, CAP.longChance, 0);
        const longLow = clamp(pair(longSpec.ms)[0], pauseHigh, CAP.longMax, pauseHigh);
        const longHigh = clamp(pair(longSpec.ms)[1], longLow, CAP.longMax, longLow);
        const fractionLow = clamp(pair(c.scroll_fraction_range)[0], 0.2, 1, fraction);
        const fractionHigh = clamp(pair(c.scroll_fraction_range)[1], fractionLow, 1, fractionLow);
        const expandLow = clamp(pair(c.expand_pause_ms)[0], CAP.expandPause, CAP.expandPauseMax, CAP.expandPause);
        const expandHigh = clamp(pair(c.expand_pause_ms)[1], expandLow, CAP.expandPauseMax, expandLow);
        const smooth = c.smooth === true;
        // 够了就停(版本 13):页面上出现某个元素,或者去重键不以某个前缀开头的条目收够了。两样都只是数据,
        // 只会让这一趟少滚几步
        const stopSelector = typeof c.stop_selector === "string" ? c.stop_selector.slice(0, 300) : "";
        const otherPrefix = typeof c.stop_other_prefix === "string" ? c.stop_other_prefix.slice(0, 100).toLowerCase() : "";
        const otherCount = otherPrefix ? clamp(c.stop_other_count, 0, CAP.items, 0) : 0;
        let others = 0; // 去重键不以 otherPrefix 开头的条目收了几条
        // 条目背后的数据里这些路径有一条取到了文字,就不点这一条的「展开正文」
        const expandUnless = (Array.isArray(c.expand_unless_state) ? c.expand_unless_state : [])
          .filter(function (p) {
            return typeof p === "string" && p.length <= 200;
          })
          .slice(0, 10);
        const between = function (low, high) {
          return Math.round(low + Math.random() * (high - low));
        };
        // 滚完一步停多久:多数时候在平常的范围里,偶尔停久一点
        const stepPause = function () {
          if (longChance && Math.random() < longChance) return between(longLow, longHigh);
          return between(pauseLow, pauseHigh);
        };
        const deadline = Date.now() + clamp(c.max_ms, 1000, CAP.ms, 300000);
        const cutoff = c.older_than ? Date.parse(c.older_than) : NaN;
        // 标题和网址在开始时记下:中途万一离开了这一页,交回去的仍是这一页的
        const startPath = location.pathname;
        const startUrl = location.href;
        const startTitle = document.title || "";

        const html = new Map(); // 去重键 → 这一条的 outerHTML
        const state = new Map(); // 去重键 → 这一条背后的数据(JSON 文字);没读到的不在里面
        const order = []; // 去重键,按第一次见到的顺序
        const tried = new Set(); // 已经处理过「展开」的条目(每条最多点一次)
        const refresh = new Set(); // 刚点开、下次见到要重新记的条目
        const visit = visitSpec(c.visit); // 点进帖子页看一眼(版本 9);null = 不点
        const values = new Map(); // 去重键 → 这一条背后的数据(对象),给「要不要点进去」用
        const judged = new Set(); // 已经判断过要不要点进去的条目
        const pages = []; // 点进去读到的:{ key, path, html }
        let visitsOn = Boolean(visit);
        let lastVisit = 0;
        let visitGap = visit ? visit.gap : 0; // 每次看完再往上加一点零头,两次的间隔不一样长
        // 退回来列表不在原处(比如回到了最上面)时:要重新滚这么多步才回得到原来读到的地方,
        // 这期间没有新条目不算「到底了」;滚完这么多步还没接上就以 lost 停
        let catchUp = 0;
        const stats = {
          rounds: 0,
          items: 0,
          expanded: 0,
          refused: 0,
          gaps: 0,
          hidden: 0,
          waited_ms: 0,
          stop: "",
        };
        if (expandUnless.length) stats.unexpanded = 0; // 有「展开正文」但没点的条目(全文在数据里)
        if (visit) stats.visits = []; // 每次点进去的结果:{ key, path, ok, why, ms }
        let older = 0;
        let idle = 0;
        let before = null; // 上一步在页面上的那些键

        function keyOf(item) {
          const link = first(item, c.key_selector);
          let key = (link && link.getAttribute("href")) || "";
          if (!key) key = "text:" + String(item.textContent || "").trim().slice(0, 200);
          if (key === "text:") return "";
          const extra = first(item, c.key_text_selector);
          if (extra) key += "|" + String(extra.textContent || "").trim();
          return key;
        }

        // 帖子编号（雪花 id）里带着发帖时刻：高位是从 2010-11-04 起算的毫秒数（和本机 features/x_feed.py 的
        // _id_time 同一种算法）。只在页面上没有 <time datetime> 时用（2026-12-16 起的新版页面）
        const ID_EPOCH_MS = 1288834974657n;
        function idTime(id) {
          if (!/^\d{16,25}$/.test(id)) return NaN;
          return Number((BigInt(id) >> 22n) + ID_EPOCH_MS);
        }

        function isOld(item) {
          // 返回 true / false;null = 这一条不参与计数
          if (Number.isNaN(cutoff) || first(item, c.skip_time_selector)) return null;
          const time = first(item, "time[datetime]");
          let at = time ? Date.parse(time.getAttribute("datetime")) : NaN;
          if (Number.isNaN(at)) {
            const own = first(item, 'a[id$="-time"]');
            const href = own ? own.getAttribute("href") || "" : "";
            const m = POST_PATH.exec(href);
            at = m ? idTime(m[1]) : NaN;
          }
          return Number.isNaN(at) ? null : at < cutoff;
        }

        // 记下当前在页面上的条目,返回 { added: 新增几条, keys: 这一步见到的键 }
        function snapshot() {
          const keys = new Set();
          let added = 0;
          for (const item of all(document, c.item_selector)) {
            const key = keyOf(item);
            if (!key) continue;
            keys.add(key);
            const now = item.outerHTML || "";
            if (!html.has(key)) {
              if (order.length >= maxItems) continue;
              html.set(key, now);
              order.push(key);
              added += 1;
              if (otherCount && key.slice(0, 5) !== "text:" && key.toLowerCase().indexOf(otherPrefix) !== 0) others += 1;
              const got = reader ? reader.read(item) : null;
              if (got) {
                state.set(key, JSON.stringify(got));
                if (visit || expandUnless.length) values.set(key, got);
              }
              const old = isOld(item);
              if (old !== null) older = old ? older + 1 : 0;
            } else if (refresh.has(key) || now.length > html.get(key).length) {
              // 已记过的只在两种情况下更新:刚展开过;或内容变多了(图片、卡片是后加载的)
              html.set(key, now);
              refresh.delete(key);
            }
          }
          return { added: added, keys: keys };
        }

        // 找下一个可以点开的元素。每次都重新读页面:点开一条之后按钮会消失、条目会重排
        function nextToExpand() {
          for (const item of all(document, c.item_selector)) {
            const key = keyOf(item);
            if (!key || !html.has(key) || tried.has(key)) continue;
            const candidates = all(item, c.expand_selector);
            if (!candidates.length) continue;
            tried.add(key);
            const got = values.get(key);
            const known =
              Boolean(got) &&
              expandUnless.some(function (path) {
                return typeof got[path] === "string" && got[path] !== "";
              });
            if (known) {
              stats.unexpanded += 1;
              continue;
            }
            const allowed = candidates.filter(function (el) {
              return mayClick(el, item);
            });
            stats.refused += candidates.length - allowed.length;
            if (allowed.length) return { el: allowed[0], key: key };
          }
          return null;
        }

        // 这一条本机想不想让点进去:条目里有 whenSelector 匹配的元素(不在 notInside 里面的),
        // 或它背后的数据里 whenState 的某个字段有值
        function wanted(item, key) {
          const hit = all(item, visit.whenSelector).some(function (el) {
            try {
              const box = visit.notInside ? el.closest(visit.notInside) : null;
              return !box || box === item || !item.contains(box);
            } catch (e) {
              return false;
            }
          });
          if (hit) return true;
          const got = values.get(key);
          if (!got) return false;
          // unlessEqual 的两个字段都有值而且相同(不分大小写)时,数据这一条件不算(比如回复的是自己)
          if (visit.unlessEqual.length === 2) {
            const a = got[visit.unlessEqual[0]];
            const b = got[visit.unlessEqual[1]];
            if (typeof a === "string" && typeof b === "string" && a && a.toLowerCase() === b.toLowerCase()) {
              return false;
            }
          }
          return visit.whenState.some(function (path) {
            const v = got[path];
            return (typeof v === "string" && v !== "") || typeof v === "number";
          });
        }

        // 找下一条要点进去的。每条只判断一次;早于窗口的、本机说读过的不点
        function nextToVisit() {
          for (const item of all(document, c.item_selector)) {
            const key = keyOf(item);
            if (!key || !html.has(key) || judged.has(key)) continue;
            judged.add(key);
            if (isOld(item) === true || !wanted(item, key)) continue;
            for (const el of all(item, visit.link)) {
              const href = mayVisit(el, item);
              if (!href) continue;
              if (!visit.skip.has(POST_PATH.exec(href)[1])) return { el: el, key: key, href: href };
              break;
            }
          }
          return null;
        }

        // 点进去、等、读、退回来。返回 false = 没能回到列表,这一趟到此为止
        async function goSee(target) {
          const rec = { key: target.key, path: target.href, ok: false, why: "", ms: 0 };
          const from = Date.now();
          stats.visits.push(rec);
          try {
            sessionStorage.setItem(AWAY, "1");
          } catch (e) {}
          target.el.click();
          const moved = await until(function () {
            return location.pathname !== startPath;
          }, VISIT_CAP.navWait);
          if (!moved) {
            rec.why = "no_nav"; // 点了没反应
          } else {
            const shown = await until(function () {
              return Boolean(first(document, visit.ready));
            }, VISIT_CAP.readyWait);
            if (!shown) {
              rec.why = "not_ready";
            } else {
              await sleep(visit.stayLow + Math.round(Math.random() * (visit.stayHigh - visit.stayLow)));
              const columns = all(document, visit.keep);
              const column = columns[columns.length - 1];
              const text = column ? String(column.outerHTML || "") : "";
              if (text && text.length <= VISIT_CAP.html) {
                pages.push({ key: target.key, path: target.href, html: text });
                rec.ok = true;
              } else {
                rec.why = text ? "too_big" : "nothing";
              }
            }
            try {
              history.back();
            } catch (e) {}
            const back = await until(function () {
              return location.pathname === startPath;
            }, VISIT_CAP.backWait);
            if (!back) {
              rec.why = rec.why || "no_back";
              rec.ms = Date.now() - from;
              return false;
            }
            // 列表回来了没有、刚才那一条还在不在原处
            const there = await until(function () {
              return all(document, c.item_selector).some(function (item) {
                return keyOf(item) === target.key;
              });
            }, VISIT_CAP.backWait);
            if (!there) {
              rec.why = rec.why || "lost";
              catchUp = stats.rounds + 5;
            }
          }
          try {
            sessionStorage.removeItem(AWAY);
          } catch (e) {}
          rec.ms = Date.now() - from;
          lastVisit = Date.now(); // 间隔从回到列表算起
          visitGap = Math.round(visit.gap * (1 + Math.random() * 0.4));
          if (rec.why) visitsOn = false; // 有一次不顺,这一趟就不再点
          return true;
        }

        for (;;) {
          if (location.pathname !== startPath) {
            stats.stop = "left"; // 不在列表页上了(比如点了没反应、过后才跳走):不再读
            break;
          }
          const wasHidden = document.hidden;
          const seen = snapshot();
          if (seen.added) catchUp = 0; // 又见到新条目了:接上了
          if (before && before.size && seen.keys.size) {
            let overlap = false;
            seen.keys.forEach(function (k) {
              if (before.has(k)) overlap = true;
            });
            if (!overlap) stats.gaps += 1;
          }
          before = seen.keys;

          if (c.expand_selector) {
            let clicked = false;
            for (let target = nextToExpand(); target; target = nextToExpand()) {
              target.el.click();
              stats.expanded += 1;
              refresh.add(target.key);
              clicked = true;
              await sleep(between(expandLow, expandHigh));
              if (location.pathname !== startPath) break;
            }
            if (location.pathname !== startPath) {
              stats.stop = "left"; // 页面去了别处:不再读、不再点、不试着回去
              break;
            }
            if (clicked) snapshot();
          }

          // 点进帖子页看一眼:一步最多一条;不在前台、离上一次太近、快到时间上限时不点
          if (
            visitsOn &&
            !document.hidden &&
            stats.visits.length < visit.max &&
            Date.now() - lastVisit >= visitGap &&
            deadline - Date.now() > VISIT_CAP.reserve
          ) {
            const target = nextToVisit();
            if (target) {
              if (!(await goSee(target))) {
                stats.stop = "left";
                break;
              }
              await sleep(between(pauseLow, pauseHigh));
              snapshot();
            }
          }

          // 标签页不在前台时页面不加载新内容:这一步没有新条目不算「到底了」
          if (!wasHidden && !catchUp) idle = seen.added ? 0 : idle + 1;
          if (order.length >= maxItems) stats.stop = "max_items";
          else if (older >= olderCount) stats.stop = "older";
          else if (otherCount && others >= otherCount) stats.stop = "enough";
          else if (stopSelector && first(document, stopSelector)) stats.stop = "marker";
          else if (idle >= idleRounds) stats.stop = "idle";
          else if (stats.rounds >= maxRounds) stats.stop = "max_rounds";
          else if (Date.now() >= deadline) stats.stop = "time";
          if (stats.stop) break;

          if (document.hidden) {
            // 不在前台(Chrome 被别的窗口挡住、最小化,或切到了别的标签页)时滚了也白滚。
            // 只是停下来等它自己回到前台,等到上限为止;不抢前台,不做别的。
            stats.hidden += 1;
            const from = Date.now();
            const until = Math.min(deadline, from + CAP.hiddenWait - stats.waited_ms);
            while (document.hidden && Date.now() < until) await sleep(CAP.hiddenPoll);
            stats.waited_ms += Date.now() - from;
            if (document.hidden) {
              stats.stop = "hidden";
              break;
            }
            await sleep(between(pauseLow, pauseHigh)); // 回到前台:给页面一步的时间,然后重新看一眼再决定滚不滚
            continue;
          }

          const dy = Math.max(1, Math.round((window.innerHeight || 800) * (fractionLow + Math.random() * (fractionHigh - fractionLow))));
          if (smooth) {
            try {
              window.scrollBy({ top: dy, left: 0, behavior: "smooth" });
            } catch (e) {
              window.scrollBy(0, dy);
            }
          } else {
            window.scrollBy(0, dy);
          }
          stats.rounds += 1;
          if (catchUp && !(catchUp -= 1)) {
            stats.stop = "lost";
            break;
          }
          await sleep(stepPause());
        }

        stats.items = order.length;
        const parts = order.map(function (key, i) {
          const extra = state.has(key) ? ' data-bsrun-state="' + esc(state.get(key)) + '"' : "";
          return '<div data-bsrun-item="' + (i + 1) + '" data-bsrun-key="' + esc(key) + '"' + extra + ">" + html.get(key) + "</div>";
        });
        // 点进去读到的帖子页:HTML 整段转义成文字放进去,免得里面的帖子被当成列表里的条目
        pages.forEach(function (page) {
          parts.push(
            '<div data-bsrun-visit="1" data-bsrun-key="' + esc(page.key) + '" data-bsrun-path="' + esc(page.path) + '">' + esc(page.html) + "</div>",
          );
        });
        return {
          stats: stats,
          html:
            '<!DOCTYPE html><html><head><meta charset="utf-8"><title>' +
            esc(startTitle) +
            '</title></head>\n<body data-bsrun-collect="' +
            esc(JSON.stringify(stats)) +
            '" data-bsrun-url="' +
            esc(startUrl) +
            '"' +
            (reader ? ' data-bsrun-state="' + esc(JSON.stringify(reader.info)) + '"' : "") +
            ">\n" +
            parts.join("\n") +
            "\n</body></html>",
        };
      }

      // ── 在页面上操作(版本 11)──────────────────────────────────────────────
      // 约定见 core/session.py 开头。本机握手时带 session 才走这里;一步一步来:交一份「页面上有什么」,
      // 等本机说下一步,做完再交一份。每一步是数据(做哪一种、对第几个元素、填什么字),不是代码。

      // 本机改不了的上限
      const SESSION_CAP = {
        actions: 40, // 一趟最多做这么多步(点、填、选、回车、滚、后退都算)
        ms: 20 * 60 * 1000, // 一趟最多开这么久
        idle: 6 * 60 * 1000, // 这么久没等到下一步,自己收掉、关标签页
        gap: 800, // 两步之间至少隔这么久
        settleMin: 300,
        settleMax: 8000,
        elements: 300, // 一份里最多列这么多个能操作的元素
        label: 80,
        href: 300,
        text: 200000, // 页面文字最多交这么多字
        fill: 500, // 一次最多填这么多字
        failures: 3, // 连着这么多次连不上本机就收掉
      };
      // 这些网站上不操作,只交页面。其中一家:账号被封过(2026-11-23),上面的按钮一律不碰。
      // 名字用字符码拼,不直接写出来:这段正文是明文放在公开仓库里的(见 core/dusk.py 开头)。别改成字面量。
      const NO_OPERATE = new RegExp(
        "(^|\\.)(" +
          String.fromCharCode(120) + "|" + String.fromCharCode(116, 119, 105, 116, 116, 101, 114) +
          ")\\.com$",
        "i"
      );
      // 这些输入框不填,里面现有的值也不读
      const NO_FILL_TYPE =
        /^(password|file|hidden|submit|button|image|reset|checkbox|radio|range|color)$/i;
      const NO_FILL_NAME = /passw|pwd|otp|cvv|cvc|card|ccnum|iban|ssn|secret|token|captcha/i;
      const OPERABLE =
        "a[href], button, input, textarea, select, summary, [role=button], [role=link], [role=tab], " +
        "[role=menuitem], [role=option], [role=checkbox], [role=radio], [role=switch]";

      function attr(el, name) {
        try {
          return String((el.getAttribute && el.getAttribute(name)) || "");
        } catch (e) {
          return "";
        }
      }

      function squeeze(text, max) {
        return String(text || "")
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, max);
      }

      function shown(el) {
        try {
          if (el.disabled) return false;
          if (attr(el, "type").toLowerCase() === "hidden") return false;
          if (el.closest("[hidden], [aria-hidden='true'], [inert]")) return false;
          if (typeof el.getClientRects === "function" && el.getClientRects().length === 0) return false;
          return true;
        } catch (e) {
          return false;
        }
      }

      function tagOf(el) {
        return String(el.tagName || "").toUpperCase();
      }

      // 这个输入框能不能填。只有这里放行的才会被改值
      function mayFill(el) {
        try {
          const tag = tagOf(el);
          if (tag !== "INPUT" && tag !== "TEXTAREA") return false;
          if (el.disabled || el.readOnly) return false;
          if (tag === "INPUT" && NO_FILL_TYPE.test(attr(el, "type"))) return false;
          const names = [attr(el, "name"), attr(el, "id"), attr(el, "autocomplete")].join(" ");
          return !NO_FILL_NAME.test(names) && !/^cc-|one-time-code/i.test(attr(el, "autocomplete"));
        } catch (e) {
          return false;
        }
      }

      // 这个元素能不能点。只有这里放行的才会被 click()。上传文件的不点(会弹出选文件的窗口)
      function mayPress(el) {
        try {
          if (el.disabled) return false;
          return !(tagOf(el) === "INPUT" && /^(file|password)$/i.test(attr(el, "type")));
        } catch (e) {
          return false;
        }
      }

      function labelOf(el) {
        const tag = tagOf(el);
        let text = attr(el, "aria-label");
        if (!text && tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "SELECT") {
          text = el.innerText || el.textContent || "";
        }
        if (!text) text = attr(el, "title") || attr(el, "placeholder") || attr(el, "alt");
        if (!text && tag === "INPUT" && /^(submit|button|reset)$/i.test(attr(el, "type"))) {
          text = attr(el, "value");
        }
        if (!text) {
          const img = first(el, "img[alt]");
          if (img) text = attr(img, "alt");
        }
        return squeeze(text || attr(el, "name"), SESSION_CAP.label);
      }

      function describe(el, index) {
        const tag = tagOf(el);
        const row = { i: index, tag: tag.toLowerCase(), label: labelOf(el) };
        const type = attr(el, "type").toLowerCase();
        const role = attr(el, "role").toLowerCase();
        if (type) row.type = type;
        if (role) row.role = role;
        try {
          if (tag === "A") row.href = String(el.href || attr(el, "href")).slice(0, SESSION_CAP.href);
          if (tag === "INPUT" || tag === "TEXTAREA") {
            row.fillable = mayFill(el);
            if (row.fillable) row.value = squeeze(el.value, SESSION_CAP.label);
            if (type === "checkbox" || type === "radio") row.checked = Boolean(el.checked);
          }
          if (tag === "SELECT") {
            const options = all(el, "option").slice(0, 40);
            row.options = options.map(function (o) {
              return squeeze(o.textContent, SESSION_CAP.label);
            });
            const picked = options[el.selectedIndex];
            if (picked) row.value = squeeze(picked.textContent, SESSION_CAP.label);
          }
        } catch (e) {}
        return row;
      }

      function fire(el, type) {
        try {
          if (typeof Event === "function") el.dispatchEvent(new Event(type, { bubbles: true }));
        } catch (e) {}
      }

      // 改输入框的值:用浏览器原本的写法,再发 input / change 两个事件(网页的框架靠它们知道值变了)
      function setValue(el, text) {
        let done = false;
        try {
          const proto = tagOf(el) === "TEXTAREA" ? HTMLTextAreaElement : HTMLInputElement;
          const desc = Object.getOwnPropertyDescriptor(proto.prototype, "value");
          if (desc && desc.set) {
            desc.set.call(el, text);
            done = true;
          }
        } catch (e) {}
        if (!done) el.value = text;
        fire(el, "input");
        fire(el, "change");
      }

      // 在输入框里按回车:先发按键事件(站内搜索多半听这个);网页没接手、输入框又在表单里,就提交表单
      function pressEnter(el) {
        let handled = false;
        const key = { key: "Enter", code: "Enter", keyCode: 13, which: 13, bubbles: true, cancelable: true };
        try {
          if (typeof KeyboardEvent === "function") {
            handled = !el.dispatchEvent(new KeyboardEvent("keydown", key));
          }
        } catch (e) {}
        try {
          if (!handled && el.form) {
            if (typeof el.form.requestSubmit === "function") el.form.requestSubmit();
            else el.form.submit();
          }
        } catch (e) {}
        try {
          if (typeof KeyboardEvent === "function") el.dispatchEvent(new KeyboardEvent("keyup", key));
        } catch (e) {}
      }

      async function sessionLoop(s) {
        if (!(await tabOwned)) {
          forget(); // 抄来的一趟(页面另开的新标签页):什么都不做,也不关这个标签页
          return;
        }
        const settle = clamp(s.settle_ms, SESSION_CAP.settleMin, SESSION_CAP.settleMax, 1500);
        const checkTitles = (Array.isArray(s.check_titles) ? s.check_titles : [])
          .filter(function (t) {
            return typeof t === "string" && t.length >= 2 && t.length <= 60;
          })
          .slice(0, 20)
          .map(function (t) {
            return t.toLowerCase();
          });
        if (!Number.isFinite(run.t0)) run.t0 = Date.now();
        if (!Number.isInteger(run.n)) run.n = 0;
        let els = [];
        let sid = "";
        let snaps = 0;
        let leaving = false; // 页面正在换成别的页面:这边不再交东西,新页面上的脚本接着做
        let lastAct = 0;
        let lastWord = Date.now();

        try {
          const bye = function () {
            leaving = true;
          };
          window.addEventListener("pagehide", bye);
          window.addEventListener("beforeunload", bye);
        } catch (e) {}

        function keep() {
          run.ts = Date.now();
          try {
            sessionStorage.setItem(KEY, JSON.stringify(run));
          } catch (e) {}
          saveTab(run);
        }

        function onCheckPage() {
          const title = String(document.title || "").toLowerCase();
          return checkTitles.some(function (t) {
            return title.indexOf(t) !== -1;
          });
        }

        function readOnly() {
          return NO_OPERATE.test(String(location.hostname || "")) || onCheckPage();
        }

        // 同源的子页面(iframe / frame)里的内容也读:Epic 的下单弹窗有一部分画在同源 iframe 里
        // (用户 2026-12-27:下单后提示「设备不受支持」,要点弹窗里的「继续」)。
        // 跨源的取不到 contentDocument,跳过;最多往下 2 层,防环。
        function sameOriginDocs(root) {
          const out = [root];
          const seen = new Set([root]);
          const walk = (doc, depth) => {
            if (depth > 2) return;
            let frames = [];
            try {
              frames = Array.from(doc.querySelectorAll("iframe, frame"));
            } catch (e) {
              return;
            }
            for (const f of frames) {
              let inner = null;
              try {
                inner = f.contentDocument || (f.contentWindow && f.contentWindow.document) || null;
              } catch (e) {
                inner = null;
              }
              if (!inner || seen.has(inner)) continue;
              seen.add(inner);
              out.push(inner);
              walk(inner, depth + 1);
            }
          };
          walk(root, 0);
          return out;
        }

        function snapshot() {
          els = [];
          const rows = [];
          let more = false;
          const docs = sameOriginDocs(document);
          if (!readOnly()) {
            for (const doc of docs) {
              for (const el of all(doc, OPERABLE)) {
                if (!shown(el)) continue;
                if (rows.length >= SESSION_CAP.elements) {
                  more = true;
                  break;
                }
                els.push(el);
                rows.push(describe(el, rows.length));
              }
              if (more) break;
            }
          }
          snaps += 1;
          sid = String(Date.now()) + "-" + snaps;
          let text = "";
          try {
            text = docs
              .map(function (doc) {
                try {
                  const b = doc.body;
                  return b ? String(b.innerText || b.textContent || "") : "";
                } catch (e) {
                  return "";
                }
              })
              .filter(function (part) {
                return part;
              })
              .join("\n");
          } catch (e) {}
          const snap = {
            sid: sid,
            url: location.href,
            title: document.title || "",
            text: text.slice(0, SESSION_CAP.text),
            cut: text.length > SESSION_CAP.text,
            elements: rows,
            more: more,
            read_only: readOnly(),
            check: onCheckPage(),
            actions: run.n,
          };
          try {
            snap.scroll = {
              y: Math.round(window.scrollY || 0),
              view: Math.round(window.innerHeight || 0),
              height: Math.round(document.documentElement.scrollHeight || 0),
            };
          } catch (e) {}
          return snap;
        }

        async function settled(ms) {
          await sleep(ms);
          await until(function () {
            return leaving || document.readyState === "complete";
          }, 5000);
        }

        // 做一步。返回 { ok, why }:why 是没做的原因,给本机看
        async function perform(a) {
          const kind = String((a && a.kind) || "");
          if (kind === "look") return { ok: true };
          if (readOnly()) return { ok: false, why: onCheckPage() ? "check" : "host" };
          if (run.n >= SESSION_CAP.actions || Date.now() - run.t0 >= SESSION_CAP.ms) {
            return { ok: false, why: "cap" };
          }
          const since = Date.now() - lastAct;
          if (since < SESSION_CAP.gap) await sleep(SESSION_CAP.gap - since);
          const wait = clamp(a.settle_ms, SESSION_CAP.settleMin, SESSION_CAP.settleMax, settle);
          if (kind === "scroll") {
            const dir = a.dir === "up" ? -1 : 1;
            run.n += 1;
            try {
              window.scrollBy({ top: dir * 0.8 * (window.innerHeight || 800), behavior: "smooth" });
            } catch (e) {}
            lastAct = Date.now();
            await settled(wait);
            return { ok: true };
          }
          if (kind === "back") {
            run.n += 1;
            keep();
            try {
              history.back();
            } catch (e) {}
            lastAct = Date.now();
            await settled(wait);
            return { ok: true };
          }
          if (a.sid !== sid) return { ok: false, why: "stale" };
          const el = Number.isInteger(a.ref) ? els[a.ref] : null;
          if (!el || el.isConnected === false) return { ok: false, why: "gone" };
          if (kind === "click") {
            if (!mayPress(el)) return { ok: false, why: "refused" };
            run.n += 1;
            keep(); // 点了可能整页换掉:先把步数记下
            try {
              // 链接本来要开新标签页的,改成在这个标签页里开:新标签页不归这一趟管
              if (tagOf(el) === "A" && attr(el, "target")) el.setAttribute("target", "_self");
              if (typeof el.scrollIntoView === "function") el.scrollIntoView({ block: "center" });
            } catch (e) {}
            await sleep(300);
            try {
              el.click();
            } catch (e) {
              return { ok: false, why: "error" };
            }
            lastAct = Date.now();
            await settled(wait);
            return { ok: true };
          }
          if (kind === "fill" || kind === "enter") {
            if (!mayFill(el)) return { ok: false, why: "refused" };
            run.n += 1;
            keep();
            try {
              if (typeof el.focus === "function") el.focus();
              if (kind === "fill") setValue(el, String(a.text == null ? "" : a.text).slice(0, SESSION_CAP.fill));
              else pressEnter(el);
            } catch (e) {
              return { ok: false, why: "error" };
            }
            lastAct = Date.now();
            await settled(kind === "fill" ? SESSION_CAP.settleMin : wait);
            return { ok: true };
          }
          if (kind === "select") {
            if (tagOf(el) !== "SELECT" || el.disabled) return { ok: false, why: "refused" };
            const options = all(el, "option");
            const index = Number.isInteger(a.option) ? a.option : -1;
            if (index < 0 || index >= options.length) return { ok: false, why: "gone" };
            run.n += 1;
            keep();
            try {
              el.selectedIndex = index;
              fire(el, "input");
              fire(el, "change");
            } catch (e) {
              return { ok: false, why: "error" };
            }
            lastAct = Date.now();
            await settled(wait);
            return { ok: true };
          }
          return { ok: false, why: "unknown" };
        }

        await until(function () {
          return document.readyState !== "loading" && Boolean(document.body);
        }, 20000);
        await settled(settle);
        if (leaving) return;

        let fails = 0;
        let result = null;
        let reply = null;
        let post = true; // 这一轮是交一份页面,还是只问下一步
        for (;;) {
          keep();
          try {
            reply = post
              ? await call("POST", "/snap", { snap: snapshot(), result: result })
              : await call("GET", "/next");
            fails = 0;
          } catch (e) {
            if (leaving) return;
            fails += 1;
            if (fails >= SESSION_CAP.failures) {
              finish({ close: true }); // 本机不在了(程序停了):收掉这一趟,关掉自己这个标签页
              return;
            }
            await sleep(2000);
            continue;
          }
          if (leaving) return;
          if (!reply || !reply.ok || reply.close) {
            finish({ close: true });
            return;
          }
          if (reply.action) {
            lastWord = Date.now();
            result = await perform(reply.action);
            result.kind = String(reply.action.kind || "");
            if (leaving) return;
            post = true;
            continue;
          }
          if (Date.now() - lastWord >= SESSION_CAP.idle || Date.now() - run.t0 >= SESSION_CAP.ms) {
            finish({ close: true });
            return;
          }
          result = null;
          post = false;
        }
      }

      // ── 交回图片(版本 12)──────────────────────────────────────────────────
      // 约定见 core/receiver.py 开头。本机握手时带 image 才走这里。

      // 本机改不了的上限
      const IMAGE_CAP = {
        side: 2000, // 缩小后长边最多这么多像素
        sideMin: 64,
        qualityMin: 0.3,
        qualityMax: 0.95,
        loadMs: 15000, // 最多等图这么久,还没加载出来就不等了
        pixels: 50000000, // 原图超过这么多像素不画(太占内存)
        chars: 6000000, // 导出的 base64 最多这么长(解出来约 4.5 MB)
      };
      const JPEG_HEAD = "data:image/jpeg;base64,";

      // 当前文档本身是不是一张图片(Chrome 把直接打开的图片网址显示成只有一个 <img> 的文档)。
      // SVG 不算:它是一份可以带脚本和外部资源的文档,不是一张位图
      function isImageDocument() {
        try {
          const type = String(document.contentType || "").toLowerCase();
          return type.indexOf("image/") === 0 && type.indexOf("image/svg") !== 0;
        } catch (e) {
          return false;
        }
      }

      // 返回 null(不是图片文档:什么都不导出)、{ type, data, width, height, full_width, full_height }
      // 或 { why: 原因码 }。不抛错;不改页面(canvas 不放进文档);不发请求。want 是本机发来的两个数
      async function exportImage(want) {
        if (!isImageDocument()) return null;
        try {
          const imgs = all(document, "img");
          if (imgs.length !== 1) return { why: "no_img" };
          const img = imgs[0];
          await until(function () {
            return img.complete;
          }, IMAGE_CAP.loadMs);
          const fullW = Number(img.naturalWidth) || 0;
          const fullH = Number(img.naturalHeight) || 0;
          if (!img.complete || fullW < 1 || fullH < 1) return { why: "not_loaded" };
          if (fullW * fullH > IMAGE_CAP.pixels) return { why: "too_big" };
          const side = Math.round(clamp(want.max_side, IMAGE_CAP.sideMin, IMAGE_CAP.side, IMAGE_CAP.side));
          const quality = clamp(want.quality, IMAGE_CAP.qualityMin, IMAGE_CAP.qualityMax, 0.85);
          const scale = Math.min(1, side / Math.max(fullW, fullH)); // 只缩小,不放大
          const width = Math.max(1, Math.round(fullW * scale));
          const height = Math.max(1, Math.round(fullH * scale));
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (!ctx) return { why: "no_canvas" };
          // JPEG 没有透明:先铺白底,透明的图(PNG 图表常见)才不会变成黑底
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);
          let url = "";
          try {
            url = canvas.toDataURL("image/jpeg", quality);
          } catch (e) {
            // 图和文档不同源时浏览器不让导出(SecurityError)。不绕:照实报
            return { why: e && e.name === "SecurityError" ? "tainted" : "failed" };
          }
          if (typeof url !== "string" || url.indexOf(JPEG_HEAD) !== 0) return { why: "failed" };
          const data = url.slice(JPEG_HEAD.length);
          if (!data) return { why: "failed" };
          if (data.length > IMAGE_CAP.chars) return { why: "too_big" };
          return {
            type: "image/jpeg",
            data: data,
            width: width,
            height: height,
            full_width: fullW,
            full_height: fullH,
          };
        } catch (e) {
          return { why: "failed" };
        }
      }

      function isReady(wait, regex) {
        if (document.readyState === "loading" || !document.body) return false;
        if (wait.selector) {
          const need = clamp(wait.selector_count, 1, 100000, 1);
          if (document.querySelectorAll(wait.selector).length < need) return false;
        }
        if (regex) {
          const text = document.body.innerText || document.body.textContent || "";
          const hits = text.match(regex);
          if (!hits || hits.length < clamp(wait.text_count, 1, 100000, 1)) return false;
        }
        return true;
      }

      async function main() {
        let task;
        try {
          task = await call("GET", "/task");
        } catch (e) {
          forget(); // 本机没在等(比如这是一个过期的链接):什么都不做
          return;
        }
        if (!task || !task.ok) {
          forget();
          return;
        }

        if (task.session && typeof task.session === "object") {
          await sessionLoop(task.session);
          return;
        }

        const wait = task.wait || {};
        const started = Date.now();
        const timeout = clamp(wait.timeout_ms, 500, 180000, 45000);
        // 连同停在验证页的时间,总共最多等多久。本机没给(旧的本机程序)就和 timeout 一样
        const hardTimeout = clamp(wait.check_timeout_ms, timeout, 300000, timeout);
        const checkTitles = (Array.isArray(wait.check_titles) ? wait.check_titles : [])
          .filter(function (t) {
            return typeof t === "string" && t.length >= 2 && t.length <= 60;
          })
          .slice(0, 20)
          .map(function (t) {
            return t.toLowerCase();
          });
        let regex = null;
        try {
          if (wait.text_regex) regex = new RegExp(wait.text_regex, "gi");
        } catch (e) {}

        // 现在是不是停在人机验证页。只看标题,不读页面内容
        function onCheckPage() {
          const title = String(document.title || "").toLowerCase();
          return checkTitles.some(function (t) {
            return title.indexOf(t) !== -1;
          });
        }

        let ready = false;
        let base = started; // 正常等待从这里算起;停在验证页时不断往后挪
        for (;;) {
          const now = Date.now();
          const onCheck = onCheckPage();
          // 版本 19:验证页优先于「就绪」。有的等待条件(比如只看 body 在不在)验证页自己就满足,
          // 先前会当场当成读好了、把验证页交回去;现在只要标题还是验证页就不算就绪,接着等它过去。
          if (!onCheck && isReady(wait, regex)) {
            ready = true;
            break;
          }
          if (now - started >= hardTimeout) break;
          if (onCheck) base = now;
          else if (now - base >= timeout) break;
          await sleep(400);
        }
        if (ready) await sleep(clamp(wait.settle_ms, 0, 30000, 800));

        // 本机要求了收集、而且页面已经就绪,才滚动;否则和版本 2 一样交整页
        let collected = null;
        const spec = ready ? stateSpec(task.state) : null;
        const reader = spec ? stateReader(spec) : null;
        if (ready && task.collect && typeof task.collect === "object" && task.collect.item_selector) {
          try {
            collected = await collectItems(task.collect, reader);
          } catch (e) {}
        }
        // 没有滚动收集时,读的是 state.item_selector 匹配到的头几个元素
        if (reader && !collected && spec.selector) {
          reader.info.rows = all(document, spec.selector).slice(0, STATE_CAP.rows).map(reader.read);
        }
        // 本机要了图、而且当前文档本身是一张图片,才导出;普通网页上 exportImage 返回 null,什么都不带
        const image = task.image && typeof task.image === "object" ? await exportImage(task.image) : null;

        const body = {
          url: location.href,
          title: document.title || "",
          ready: ready,
          elapsed_ms: Date.now() - started,
        };
        if (collected) {
          body.html = collected.html;
          body.collect = collected.stats;
        } else {
          body.html = document.documentElement ? document.documentElement.outerHTML : "";
        }
        const resources = resourcesFor(task.resources);
        if (resources) body.resources = resources;
        const media = mediaFor(task.media);
        if (media) body.media = media;
        if (reader) body.state = reader.info;
        if (image) body.image = image;

        let reply = null;
        try {
          reply = await call("POST", "/page", body);
        } catch (e) {}
        finish(reply);
      }

      if (run) {
        begin();
        return;
      }
      // 没有标记:看这个标签页是不是从一趟带标记的网址跳过来的(换了域名)。不是就什么都不做
      try {
        if (typeof GM_getTab !== "function") return;
        GM_getTab(function (tab) {
          const kept = tab && tab.bsrun;
          if (!valid(kept)) return;
          run = { token: kept.token, port: kept.port, ts: kept.ts, t0: kept.t0, n: kept.n };
          viaTab = true;
          begin();
        });
      } catch (e) {}
    })();
  }
})();
