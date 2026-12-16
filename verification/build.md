# 1.0.0 · 工坊首发版构建核对

[源码](https://github.com/apo-so/ck3-silk-and-silver-handbook/tree/v1.0.0-ck3-1.21.2-player) · [下载页](https://github.com/apo-so/ck3-silk-and-silver-handbook/releases/tag/v1.0.0-ck3-1.21.2-player) · [逐文件清单](build.json)

从仓库根目录运行以下命令。使用全新的输出目录。

~~~sh
python build.py --out dist-check --verify
python verification/check.py dist-check
~~~

下表对应 GitHub 附件。Steam 分发的目录另带条目编号及封面。

| 附件 | 字节 | SHA-256 |
|---|---:|---|
| ck3-silk-and-silver-handbook-v1.0.0-ck3-1.21.2-player-offline.zip | 21536109 | 7c9e5e36f2ae56269514fbd60a90b9e52a3d9ed0fae9650f201f4c9f468b27ab |
| ck3-silk-and-silver-handbook-v1.0.0-ck3-1.21.2-player-web.zip | 19829599 | 414854a6e7cecf45c98450fb978078fe62c007a5283bb6e023f16fe9796c8f61 |
| ck3-silk-and-silver-handbook-v1.0.0-ck3-1.21.2-player.html | 21491819 | 5db89f46ac361d0196ac0cb27bbfcc110e8cff5b91437c5791f3ab6080b81e98 |
| OFL.txt | 4389 | 5a5034c09a2776a96bd8269698694a59967537e2fa4cae11ae0031836de47214 |
| SHA256SUMS.txt | 459 | 3df6d218682412f0292a95cf32b123732554a0d4b934b44a4a4d2db4de9bbcb1 |
