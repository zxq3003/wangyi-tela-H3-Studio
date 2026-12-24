# WangYi AI Studio

给 [tela](https://github.com/sfumato-ai/tela)（MiniMax-H3 推理引擎）做的本地工作台：一个窗口里做多参视频/动作迁移&人物替换、首尾帧生视频、文生视频、H3 文生&图生图，带素材管理、分镜 md、历史记录和在线更新。Windows 10/11 64 位，NVIDIA 显卡，显卡驱动 580 或更新（自带的 tela 内核是 CUDA 13.4 版）。

免费，仅限非商业使用。

配套 [wangyi-ComfyUI 超级整合包](https://fcnfvp8qowdj.feishu.cn/wiki/Rr4XwST66iMhtdkxv28cr5eyn2f)（内置 200+ 精品工作流）。

## 下载

到 [Releases](https://github.com/zxq3003/wangyi-tela-H3-Studio/releases/latest) 下载，解压后双击 `wangyi-tela-H3-Studio.exe`。

模型不在包里：

- 把模型包解压到程序文件夹里的 `models`（结构和 ComfyUI 的 `models` 一样），或者
- 在 设置 → 模型目录 里填已有的 ComfyUI `models` 文件夹。

需要的模型：

**全套 models 下载**：[百度网盘](https://pan.baidu.com/s/1UP8W3TOA3HUj4WaDcYKrmg?pwd=vqji)（提取码 `vqji`） · [夸克网盘](https://pan.quark.cn/s/04bce30947ec)

| 位置 | 文件 |
| --- | --- |
| `text_encoders/` | `qwen3vl_32b_minimax_h3_int8_convrot.safetensors` |
| `vae/` | `minimax_h3_video_vae_int8_convrot.safetensors`、`minimax_h3_audio_vae_fp32.safetensors`，生图另需 `minimax_h3_image_vae_fp16.safetensors` |
| `diffusion_models/` | 剪枝版（pruned）主模型，如 `minimax_h3_ref2va_pruned_int8_convrot`、`minimax_h3_fl2va_pruned_int8_convrot`、`minimax_h3_image_pruned_bf16` |
| `loras/` | 加速 LoRA 等，按需 |
| `latent_upscale_models/` | latent 二采用的放大模型，如 `minimax_h3_latent_upscaler_3d_conv_v1_bf16`，按需 |
| `model_patches/` | ControlNet-Union v2（剪枝版 `minimax_h3_fun_controlnet_union_2.0_pruned_*`），按需 |
| `dials/` | dial 风格引导向量，按需 |
| `diffusion_models/` 或 `upscale_models/` | 超分用的 RelayVSR（`relayvsr_x2_lightx2v_*`，Flash VAE 放 `vae/`）或 SeedVR2，按需 |

文本编码器和 VAE 的文件名不完全一样（比如 uncensored 版、放在子文件夹里）也能认。

## 更新

设置 → 软件更新 → 检查更新。只换程序文件，`models`、素材、成片、设置不动；装到一半出错会自动回滚。没有网络时可以「从本地更新包安装」（Releases 里的 `wangyi-tela-H3-Studio-<版本>.zip`）。

## AI 控制（MCP）

支持 MCP 的 AI（Claude Desktop、Claude Code、Cursor、Codex 等）可以直接控制这个软件：改生成参数、放素材、读分镜 md、提交生成、等出片、看历史、改设置、清缓存。AI 改的参数界面上马上能看到，你在界面上改的 AI 也读得到。

配置：打开软件 → 右上角设置 → 「AI 控制（MCP）」，点「复制 MCP 配置」，粘贴进 AI 客户端的 MCP 配置文件（Claude Desktop 是 `claude_desktop_config.json`，Cursor 是 `.cursor/mcp.json`）；Claude Code 点「复制 Claude Code 命令」在终端运行。配置大致是：

```json
{ "mcpServers": { "wangyi-tela-h3-studio": {
    "command": "<程序目录>\\python\\python.exe",
    "args": ["<程序目录>\\webui\\mcp_server.py"] } } }
```

用的时候软件要开着（没开时 AI 可以调 `launch_app` 启动）。

## 源码

- `webui/`：后台（`server.py`，只用 Python 标准库）和页面（`static/`）
- `update-tools/make_update.py`：打更新包并签名（RSA-2048，纯标准库）

直接跑源码：把 tela 的 Windows 发行包（`tela-windows-x86_64-cu134.zip`，0.5.20 以上）解压到仓库根目录（得到 `bin/`、`assets/` 等），然后 `python webui/server.py`。

更新包带 RSA 签名，私钥不在仓库里。自己改了再分发的话，用 `python update-tools/make_update.py genkey` 生成你自己的密钥，并把 `webui/update-sources.json` 换成你自己的地址。

## 第三方组件

见 [third_party/NOTICE.md](third_party/NOTICE.md)。tela 按 Sfumato Source-Available Community License，FFmpeg 按 GPLv3。
