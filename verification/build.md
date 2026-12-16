# 1.0.0 · CK3 1.21.2 构建与核对

[版本源文件](https://github.com/apo-so/ck3-silk-and-silver-handbook/tree/v1.0.0-ck3-1.21.2) · [下载件](https://github.com/apo-so/ck3-silk-and-silver-handbook/releases/tag/v1.0.0-ck3-1.21.2) · [构建输入和附件清单](build.json)

从干净目录使用 CPython 3.13.3 重建，逐个核对 ZIP 内文件与完整附件摘要。可将下载文件的 SHA-256 与下表、发布页或 [SHA256SUMS.txt](../SHA256SUMS.txt) 比较。清单自身不计入清单。

| 附件 | 字节 | SHA-256 |
|---|---:|---|
| [ck3-silk-and-silver-handbook-v1.0.0-ck3-1.21.2-offline.zip](https://github.com/apo-so/ck3-silk-and-silver-handbook/releases/download/v1.0.0-ck3-1.21.2/ck3-silk-and-silver-handbook-v1.0.0-ck3-1.21.2-offline.zip) | 21536229 | b34f70458d962ef0a5a74749dec10fe96719a4f390434d1acc3f42ec4803fc33 |
| [ck3-silk-and-silver-handbook-v1.0.0-ck3-1.21.2-web.zip](https://github.com/apo-so/ck3-silk-and-silver-handbook/releases/download/v1.0.0-ck3-1.21.2/ck3-silk-and-silver-handbook-v1.0.0-ck3-1.21.2-web.zip) | 19829716 | 6014af44ffec71e5ea3cec687834fad3dfafaa48312ff1967ee6053cea54eb1c |
| [ck3-silk-and-silver-handbook-v1.0.0-ck3-1.21.2.html](https://github.com/apo-so/ck3-silk-and-silver-handbook/releases/download/v1.0.0-ck3-1.21.2/ck3-silk-and-silver-handbook-v1.0.0-ck3-1.21.2.html) | 21491935 | 91d486068426ad95f5cff788573069746af52e6afa8ee69ccc408731009bf965 |
| [OFL.txt](https://github.com/apo-so/ck3-silk-and-silver-handbook/releases/download/v1.0.0-ck3-1.21.2/OFL.txt) | 4389 | 5a5034c09a2776a96bd8269698694a59967537e2fa4cae11ae0031836de47214 |
| [SHA256SUMS.txt](https://github.com/apo-so/ck3-silk-and-silver-handbook/releases/download/v1.0.0-ck3-1.21.2/SHA256SUMS.txt) | 438 | 25903f58f64991abbc63a26e7a9e48737f7b6a27a167ab241089d3ceffee1614 |

在仓库根目录运行以下命令，使用全新的输出目录。

~~~sh
python build.py --verify --out dist-check
python verification/check.py dist-check
~~~

核验脚本检查源文件、验收材料和指定的构建产物。它不执行游戏或浏览器。复测方法见[验收报告](README.md)。
