# 交互式玩家手册 · 1.0.0 验收报告

**2026-12-16，Windows，Microsoft Edge 159.0.4402.55，Playwright 1.62.0。** 从 1.0.0 的 CK3 1.21.2 适配源码重建三份成品，再用浏览器点击其中的控件。离线单文件连续操作的 [59 个检查点](actions.md) 全部通过。另从离线 ZIP 和网页 ZIP 解压，在下列四种条件下测试。这里的数字来自演练样本，不能用来证明游戏引擎的结算结果。

[分项结果](actions.md) · [结构化读数](browser.json) · [构建及下载校验](build.md) · [对应的游戏实机证据](https://github.com/apo-so/ck3-silk-and-silver-toolkit/tree/main/verification)

## 从一次实际操作看结果

| 操作 | 前值与后值 | 需要区分的行为 |
|---|---|---|
| 在威尼斯点城堡等级 2，再点降级 | [已建 3，预览 2](images/preview.jpg) → [已建 2，附属槽 2/2](images/downgrade.jpg) | 预览不改变已建等级。降级后可用槽位随之变化。 |
| 选木料，点「调入 · 缺口 20」，再撤回 | [进口 60](images/wide-before.jpg) → [进口 80](images/wide-after.jpg) → 60 | 需求保持 80。先前的一笔委托回到零。 |
| 在雅典选空地 4，建造花园 | 室外 3/5 → [花园位于 4 号，5 号仍空](images/wide-garden.jpg) → 拆除后 3/5 | 练习可以指定位置。游戏里的自动落位另有规则。 |
| 预览工匠，随后速切 | 当前仍为贸易商，预览加成 +15% → 当前为工匠，经验 21/100 | 预览和生效分开检查。三项声誉事件逐个选择，再跨页确认状态。 |
| 更改现行驱逐法，定位原案并提前截止日 | [现行法改变，原案仍是依法驱逐](images/law.jpg) → [截止日变为 9 月 16 日](images/deadline.jpg) | 赞成 3、反对 15。这里只模拟截止日，不推算真实投票结果。 |

## 1.21.2 城堡与市场

四组浏览器检查都从威尼斯城堡 III 开始，依次预览 IV、I、II、III。聚落规模基准依次为 +15、+20、+5、+10、+15，控制力基准依次为 +3、+5、+1、+2、+3。预览期间已建等级始终是 III。对照的是原版 00_castle_buildings.txt 和 district_values.txt 中的对应条目。[等级 II 的实际预览](images/preview.jpg)

市场章新增开罗实测结果与撤单限制，四组页面均查到对应文字。可操作练习仍用威尼斯木料。手册中的实机图保留原拍摄版本。

## 桌面与窄屏

| 浏览器条件 | 视口 | 读回次数 | 复测内容 |
|---|---|---:|---|
| 本地 HTTP 站点 | 1920 × 1080 | 20 | 五页、搜索、换章保留、重置 |
| 断网打开订阅包里的 HTML | 1920 × 1080 | 20 | 同上 |
| 本地 HTTP 站点 | 390 × 844 | 12 | 城堡预览、木料调入与撤回、庄园花园 |
| 断网打开订阅包里的 HTML | 390 × 844 | 12 | 同上 |

这 64 次读回与单文件的 59 项有重复，不合计为独立用例。四次都检查了练习区高度、首屏可见、页面宽度及章节联动，未记录脚本捕获的页面错误。早期版本曾出现窗口压成窄条的问题，本轮也核对了窗口高度。单文件脚本另有 1440 × 965 和 390 × 845 两种视口。

[桌面初始画面](images/wide-home.jpg) · [窄屏初始画面](images/narrow-home.jpg) · [窄屏建成花园](images/narrow-garden.jpg)

| 木料调入前 | 木料调入后 |
|---|---|
| ![缺口 20](images/narrow-before.jpg) | ![缺口 0](images/narrow-after.jpg) |

## 兼容性与已知限制

- 视口模拟不等于真机触屏测试。Safari、Firefox、移动端真机及无解压流支持的浏览器没有在本轮验证。
- 网页包通过本机回环地址提供服务。公网站点可独立更新，公开地址曾出现正文先加载、练习区稍后显示的情况。这里不对公网首屏速度或网页与发版包逐字节一致性作保证。
- ZIP 解包验证不代表通过 Steam 客户端完成订阅。外部下载、互联网访问条件与各地区网络未覆盖。
- 练习不写入游戏。未穷举所有地产、货物、法律、每章的每个分支或所有异常路径。

## 如何复跑

从含有 verification 目录的仓库根目录执行。需要 Python 3.10 以上、Playwright 及可用的 Chromium。以下命令使用干净目录，安装依赖时需要联网。复核时用了 Edge，默认可使用 Playwright Chromium。若要指定 Edge，在运行脚本前设置环境变量 READER 为 msedge。

~~~sh
python build.py --verify --out dist-replay
python -m pip install playwright==1.62.0
python -m playwright install chromium
python verification/offline.py dist-replay/ck3-silk-and-silver-handbook-v1.0.0-ck3-1.21.2-player.html dist-replay/actions
python -m zipfile -e dist-replay/ck3-silk-and-silver-handbook-v1.0.0-ck3-1.21.2-player-offline.zip dist-replay/offline
python -m zipfile -e dist-replay/ck3-silk-and-silver-handbook-v1.0.0-ck3-1.21.2-player-web.zip dist-replay/web
python verification/screens.py dist-replay
~~~

[单文件操作脚本](offline.py) 和 [双端视口脚本](screens.py) 会写入本地截图与读数。不要把本地诊断日志直接对外发布。版本界面变动时要先校对操作路径和预期结果。
