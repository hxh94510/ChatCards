# 十万分之一

浏览器里的群聊台词抽卡游戏。撕开卡包，收集台词，查看六维属性、图鉴和奖杯。

[开始游戏](https://hxh94510.github.io/ChatCards/)

进度保存在当前浏览器。更换设备、切换站点或清理数据前，请在「礼物 → 存档与说明」导出存档。

台词评分仅供娱乐。玩法参考 [四万分之一](https://ani.linxy.dev/) 和 [1000亿分之一](https://github.com/eric-thy/100bcards)。
公开版使用群昵称，保留发言时间和上下文。请尊重群友隐私。

## 构建网页版

推送到 main 后，GitHub Actions 使用已处理的昵称版 pool.js 自动生成轻量首页和按需加载的卡池分块，并发布到 Pages。

本地预览请运行 `python build.py` 和 `python -m http.server --bind 127.0.0.1`。仓库根目录旧版 index.html 仅用于兼容，线上入口由构建脚本生成。
