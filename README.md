# 流明 · LUMEN

一款关于光的原创网页解谜游戏。暖白纸感、琥珀与靛蓝的双色光源，10 个关卡分布在「晨光 / 浮光 / 余晖」三个章节里。

![流明首页](docs/home.webp)

在线预览：https://axiomofchoice-hjt.github.io/lumenpuzzles/

## 玩法

- 点击**亮着**的方块，它会消失。
- `+` 方块消失时，把周围八格（以自身为中心的 3×3，不含自身）**点亮**。
- `−` 方块消失时，把周围八格**熄灭**。
- 清空棋盘即通关；走不通时可以撤销或重开。

星级与提示次数挂钩：不用提示得 3 星，用 1 次得 2 星，用 2 次及以上得 1 星。进度、星级和声音设置保存在 `localStorage` 中（键名 `lumen.progress.v1`）。

![游戏界面](docs/game.webp)

## 部署

推送到 `main` 后会触发 `.github/workflows/deploy.yml`：运行测试、构建，并把 `dist` 发布到 `gh-pages` 分支。仓库使用 SHA-256 对象格式，所以 workflow 使用原生 Git 完成检出和发布。

## 本地运行

```bash
npm install
npm run dev
```

打开终端给出的地址（默认 `http://localhost:5173`）。生产构建与预览：

```bash
npm run build
npm run preview
```

运行逻辑测试：

```bash
npm test
```

## 操作

| 操作 | 方式 |
| --- | --- |
| 消除方块 | 点击亮块 |
| 撤销 | 底部「撤销」或 `Z` |
| 提示 | 底部「提示」或 `H` |
| 重来 | 底部「重来」或 `R` |
| 关闭说明 | 弹窗右上角、点击遮罩或 `Esc` |

桌面端右侧会显示进度、规则和小提示；窄屏下自动收为棋盘下方的速览和提示卡。声音可随时开关，震动只在支持的设备上触发，并遵循系统的「减少动态效果」偏好。

## 项目结构

```text
src/
  components/      首页、关卡、棋盘、教学与结算弹窗
  game/
    levels.ts      10 个关卡布局与章节信息
    engine.ts      3×3 邻域、落子、胜负与死局判定
    solver.ts       DFS 求解器 / 已知解提示
    solutions.ts   全部关卡的经验证解法
    storage.ts     本地进度
    sound.ts       Web Audio 合成音效
  styles.css       纸感视觉、棋盘材质与动效
```

技术栈：React 18 + TypeScript + Vite 6 + Vitest + lucide-react。音效由 Web Audio 实时合成，没有外部音频资源。
