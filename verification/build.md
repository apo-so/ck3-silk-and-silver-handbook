# 构建与发布校验

**源代码**　[v1.0.0 · b3f82ba43073](https://github.com/apo-so/ck3-silk-and-silver-handbook/tree/v1.0.0)　·　[下载页](https://github.com/apo-so/ck3-silk-and-silver-handbook/releases/tag/v1.0.0)　·　[源文件和成品 SHA-256](build.json)

从 v1.0.0 的独立副本在 Windows 上运行 Python 3.13.3。构建器将压缩包内的路径和解压内容逐项对照，再计算完整成品的 SHA-256。本次重建的 3 个成品都与发布清单和 GitHub 给出的整件摘要相符。验收材料在 main 分支维护，发布标签保持原提交。

| 附件 | 字节数 | 重建摘要 | 发布时下载比对 |
|---|---:|---|---|
| [OFL.txt](https://github.com/apo-so/ck3-silk-and-silver-handbook/releases/download/v1.0.0/OFL.txt) | 4,389 | 附带文件 | 完整 |
| [SHA256SUMS.txt](https://github.com/apo-so/ck3-silk-and-silver-handbook/releases/download/v1.0.0/SHA256SUMS.txt) | 405 | 附带文件 | 完整 |
| [ck3-silk-and-silver-handbook-v1.0.0-offline.zip](https://github.com/apo-so/ck3-silk-and-silver-handbook/releases/download/v1.0.0/ck3-silk-and-silver-handbook-v1.0.0-offline.zip) | 19,977,534 | 一致 | 分段比对 6,017,342 字节 |
| [ck3-silk-and-silver-handbook-v1.0.0-web.zip](https://github.com/apo-so/ck3-silk-and-silver-handbook/releases/download/v1.0.0/ck3-silk-and-silver-handbook-v1.0.0-web.zip) | 19,116,785 | 一致 | 分段比对 4,961,009 字节 |
| [ck3-silk-and-silver-handbook-v1.0.0.html](https://github.com/apo-so/ck3-silk-and-silver-handbook/releases/download/v1.0.0/ck3-silk-and-silver-handbook-v1.0.0.html) | 19,417,274 | 一致 | 分段比对 6,834,362 字节 |

“重建摘要”对照本地源码生成的文件和远端摘要。“下载比对”单独列出发布当天实际取回并比对过的内容。三个大文件遇到网络中断，记录的是与本地逐字节比对的非重叠片段，不能当作完整下载测试。

在仓库根目录运行以下两条命令。

~~~sh
python build.py --verify --out dist-check
python verification/check.py dist-check
~~~

使用未创建或空的输出目录。不同 Python 或压缩库可能改变 ZIP 的字节结果。直接运行 `python verification/check.py` 可检查公开记录、截图和版本源文件。它只做本地完整性检查，不启动游戏或重演浏览器操作。手动复现实测请看[验收报告](README.md)。
