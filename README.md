# game5 · 五子棋

基于 Canvas 的网页五子棋小游戏，纯前端、无构建依赖。

## 运行

由于使用了 ES 模块，需通过本地服务器打开（不能直接双击 `file://`）：

```bash
npm start
# 或
npx serve .
# 或
python -m http.server 8080
```

然后在浏览器访问对应地址（如 http://localhost:3000）。

## 玩法

- 15×15 棋盘，黑棋先手，双人轮流落子
- 点击交叉点落子，最后一手以红圈标记
- **重新开始**：清空棋盘 / **悔棋**：撤销上一手
- 任意方向连成五子即获胜

## 目录结构

```
game5/
├── index.html      页面与样式
├── src/game.js     游戏逻辑（ES 模块）
└── package.json
```
