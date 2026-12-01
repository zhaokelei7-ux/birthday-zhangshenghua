# 章圣花的生日祝福

一份黄金像素风金店主题的单页生日祝福。整页是一座俯视角的像素金店：招牌、金条展柜、红毯、招财猫，中央展台摆一座三层金蛋糕。28 位送祝福的人对应 28 个扇区，姓名为横排大字；蛋糕下方可以展开 28 人名单，也可以直接点名字。28 块全部点亮后，金店下起金币雨、放起像素烟花。

## 本地预览

ES Modules 不能直接用 `file://` 打开，需要起一个本地服务器：

```bash
/d/miniconda/envs/finpy/python.exe -m http.server 8000
```

打开 http://localhost:8000/ 。

## 目录结构

```
index.html            页面结构
styles.css            全部样式
js/geometry.js        扇区几何与姓名坐标（纯函数）
js/hit.js             画布坐标 → 扇区（纯函数）
js/state.js           点亮/播放状态机（纯函数）
js/storage.js         localStorage 读写
js/audio.js           语音播放、进度与结束回调
js/scene.js           像素金店与三层金蛋糕绘制、特效
js/pixel.js           调色板、种子随机、像素绘图
js/finale.js          金币雨 + 像素烟花
js/app.js             页面渲染与事件
data/people.json      28 人名单与祝福
data/audio-manifest.json  音频清单（当前 19/28）
scripts/              音频转码、资源校验、截图与端到端检查
tests/                Node / Python 测试
docs/                 设计文档与实施计划
```

## 改名单与祝福

直接编辑 `data/people.json`。数组顺序就是排布顺序：

- 前 20 位同学：冲刺 → 战神 → 超越 → 力量，各 5 人；
- 接着 7 位志工；
- 最后 1 位班主任。

每条记录包含 `name`、`group`（`classmate` / `volunteer` / `teacher`）、`team`、`blessing`。祝福 8–300 字。改完跑一次校验：

```bash
/d/miniconda/envs/finpy/python.exe scripts/check_assets.py
```

寿星章圣花不在名单里；当前名单中章圣花原来的超越队位置由周美琪补上。

## 补录音与转写

1. 每人录一段，安静环境，2–15 秒（长一点也没关系）。
2. 文件按姓名命名，例如 `宋书涵.m4a`，放进 `audio-src/`；`叶志睿` 这类文件名会按 `people.json` 的姓名匹配。
3. 转码并生成 manifest：

```bash
/d/miniconda/envs/finpy/python.exe -m pip install imageio-ffmpeg
/d/miniconda/envs/finpy/python.exe scripts/convert_audio.py
```

脚本会转成 `audio/p01.mp3` …（单声道 16kHz 64kbps、响度归一化），生成 `data/audio-manifest.json`，并打印缺失名单。页面检测到 manifest 后会自动变成「先播放语音、播完点亮」的流程，不需要改代码。

当前已加入 19 段录音；姚蓬杰、张慧峰、冯伟、周美琪、邓可、唐文瀚、黄崇珂、彭文、高大保还没有录音，这几个人点击后只显示文字祝福，不播放。

4. 批量转写录音文字（可选）：

```bash
/d/miniconda/envs/finpy/python.exe -m pip install faster-whisper zhconv
/d/miniconda/envs/finpy/python.exe scripts/transcribe_audio.py
```

结果写到 `data/transcripts.json`；校对后把文字写回 `data/people.json` 的 `blessing` 字段。没有录音的人仍然可以直接点亮并显示原有文字祝福。

## 校验与测试

```bash
# 人员/祝福/音频清单校验；没录音时非严格模式也通过
/d/miniconda/envs/finpy/python.exe scripts/check_assets.py

# 部署前严格检查：要求 28 段音频齐全且 > 0.3 秒
/d/miniconda/envs/finpy/python.exe scripts/check_assets.py --strict

# Node 测试（名单、几何、命中、状态、存储）
npm test

# Python 音频工具测试
/d/miniconda/envs/finpy/python.exe -m unittest discover -s tests -p "test_*.py" -v
```

## 截图与交互自检

先启动本地服务器和带远程调试端口的 Chrome，再运行：

```bash
"/c/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --disable-gpu \
  --remote-debugging-port=9338 --window-size=1280,900 about:blank &

node scripts/shoot.mjs .superpowers/sdd/shots   # 首屏、卡片、终局截图
node scripts/e2e.mjs                            # 点击/持久化/重置/终局回归
node scripts/a11y.mjs                           # 375px、键盘、减动效
```

截图输出在 `.superpowers/sdd/shots/`（已 gitignore）。

## 部署 / 线上地址

已部署到 GitHub Pages：

- 线上：https://zhaokelei7-ux.github.io/birthday-zhangshenghua/
- 仓库：https://github.com/zhaokelei7-ux/birthday-zhangshenghua （公开仓库，页面和名单可被直接访问，页面已加 `noindex`）

更新方式：推送到 `main` 后 GitHub Pages 会自动重新发布。

## 字体

页面文字统一使用系统无衬线字体（`system-ui` / PingFang SC / 微软雅黑），不加载外部字体；像素风格只保留在金店场景的图形绘制里。

## 隐私

页面加了 `noindex`，不会被搜索引擎收录。如果之后公开部署，免费静态托管通常意味着名单和音频可被直接访问；音频文件使用编号命名，不在 URL 中暴露姓名。
