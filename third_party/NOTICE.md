# 第三方组件

完整包里带了下面这些别人的东西，各按各的许可：

| 组件 | 在包里的位置 | 许可 | 来源 |
| --- | --- | --- | --- |
| tela（MiniMax-H3 推理引擎） | `bin/`、`assets/`、`presets/`、`lib/`、`include/` | Sfumato Source-Available Community License v1.0（`bin/LICENSE-tela.txt`）。个人和非商业可用；商业主体有营收和融资上限，详见许可原文 | https://github.com/sfumato-ai/tela |
| FFmpeg（gyan.dev full build） | `ffmpeg/` | GPLv3（`ffmpeg/LICENSE.txt`），源码和构建信息见 `ffmpeg/README.txt` | https://www.gyan.dev/ffmpeg/builds/ |
| Python 3.10 embeddable | `python/` | PSF License（`python/LICENSE.txt`） | https://www.python.org |
| Microsoft WebView2 SDK | `desktop/lib/` | 见 `desktop/lib/WebView2-LICENSE.txt` | https://www.nuget.org/packages/Microsoft.Web.WebView2 |
| Inter、JetBrains Mono、Space Grotesk 字体 | `webui/static/fonts/` | SIL Open Font License 1.1 | 各字体官方仓库 |

模型不在包里，模型的许可以各自发布页为准。

## 原片脸部模糊用到的库和模型

- **NumPy** 1.26.4（BSD-3-Clause）：https://numpy.org ，许可见 `python/Lib/site-packages/numpy-1.26.4.dist-info/LICENSE.txt`
- **ONNX Runtime** 1.19.2（MIT）：https://onnxruntime.ai ，许可见 `python/Lib/site-packages/onnxruntime/LICENSE`
- **YuNet 人脸检测模型** `assets/face/face_detection_yunet_2023mar.onnx`（MIT，来自 OpenCV Zoo）：https://github.com/opencv/opencv_zoo/tree/main/models/face_detection_yunet
