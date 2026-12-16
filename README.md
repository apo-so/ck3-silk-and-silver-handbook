# 丝绸与白银研学工具包交互式玩家手册

[Steam 创意工坊 · 丝绸与白银研学工具包交互式玩家手册](https://steamcommunity.com/sharedfiles/filedetails/?id=3857110324) · [配套工具包](https://steamcommunity.com/sharedfiles/filedetails/?id=3857110316)

[功能验收与对照图](verification/README.md) · [兼容性与已知限制](verification/README.md#兼容性与已知限制) · [构建与发布校验](verification/build.md)

[在线体验（独立更新）](https://37pw2uiiomfdx9dqqie.traesite.cn/) · [下载离线单文件](https://github.com/apo-so/ck3-silk-and-silver-handbook/releases/download/v1.0.0-ck3-1.21.2-player/ck3-silk-and-silver-handbook-v1.0.0-ck3-1.21.2-player.html) · [全部下载件](https://github.com/apo-so/ck3-silk-and-silver-handbook/releases/tag/v1.0.0-ck3-1.21.2-player) · [游戏内工具包](https://github.com/apo-so/ck3-silk-and-silver-toolkit)

![手册中的城堡等级预览](docs/gallery/01_首页预览.jpg)

打开首页就能试。用目录选择章节，照着说明在中间的练习区操作。手册独立运行，只改变练习样本，不会修改游戏存档。

## 1.0.0 · CK3 1.21.2

城堡 I 至 IV 的预览同步了聚落规模和控制力基准。「市场供需」补入开罗调入与撤单的实测读数，原有威尼斯练习可以继续操作。

[本次下载](https://github.com/apo-so/ck3-silk-and-silver-handbook/releases/tag/v1.0.0-ck3-1.21.2-player) · [原 1.0.0 下载](https://github.com/apo-so/ck3-silk-and-silver-handbook/releases/tag/v1.0.0)

## 第一次练习

选择「市场供需」，在威尼斯点木料。需求 80、进口 60，差 20。点「调入 · 缺口 20」，再点「只撤当前市场委托」，观察进口量从 60 变成 80，再回到 60。也可以比较城堡等级、在雅典建花园、切换商会宗旨或对照共和国现行法与原案。

| 下载件 | 用法 |
| --- | --- |
| `.html` | 用新版 Edge 或 Chrome 直接打开。无需联网、启动游戏或添加播放集。请按原文件保存，不要用编辑器转换编码。 |
| `-offline.zip` | 含同一份手册、启动器描述、缩略图与说明。解压后打开目录里的 HTML。 |
| `-web.zip` | 将 index.html 和 assets 一同放到静态站点根目录。保留相对路径，使用 HTTPS 或本机 HTTP 预览。 |

## 从源码重建

从仓库根目录运行 `python build.py --verify`，三个成品输出至 `dist`。仅需 Python 标准库，发布构建为 CPython 3.13.3。不同 Python 或压缩库版本可能影响压缩摘要。修改后执行 `python build.py --out dist-dev`，使用新的输出目录。

- [可编辑手册](源码/手册) 的 `chapters.js`、`book.js`、`book.css` 控制正文、导航与布局。`state.js`、`模拟事务.js` 与 `初始场景.js` 负责练习区交互和样本。
- [生成双端](制作工具/生成双端.py) 读取手册源文件、媒体索引和二进制素材。执行 `python 制作工具/生成双端.py preview` 后，在 `preview/在线部署` 中运行 `python -m http.server 8000 --bind 127.0.0.1`，再访问本机 8000 端口。
- `python 制作工具/media.py media-export` 将媒体解包为可编辑的 WebP、JSON 和字体，键名与文件名见 catalog.json。修改后用 `python 制作工具/media.py edited-source --import-from media-export` 生成独立源码副本。核对后可将其中的媒体与索引成对替换到源目录再构建。保留键名和媒体格式。
- [工坊介绍](docs/workshop/工坊介绍_BBCode.txt) · [展示图](docs/gallery) · [封面](art/cover.png) · [版本说明](CHANGELOG.md)

网站可以独立更新，固定版本以本仓库 v1.0.0-ck3-1.21.2-player 附件为准。游戏中的货物成交和表决仍由游戏计算。

作者 [apo-so](https://github.com/apo-so) · [素材说明](NOTICE.md) · [字体许可](OFL.txt)
