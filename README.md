# Twinprint · 双生拟态

![cover](promo/cover.png)

一套操作，两个身体。镜子两边各有一只小怪物，共用同一套按键，又能各自变成身边的东西，所以同一个指令在两边的结果不同。43 关，手机和电脑都能玩。

A mirror-twin grid puzzle: one set of controls, two bodies, each able to mimic what stands beside it. 43 levels, phone and desktop.

[宣传视频 / Trailer](promo/trailer.mp4)

## 操作

方向键或滑动移动，空格或屏幕上的红色圆键拟态，R 重来。

## 构建

只需要 Node，没有依赖。

```
node build.js            # dist/index.html + dist/music/，放到网站上用
node build.js --single   # dist/single.html，音乐也内嵌，双击就能玩
node build.js --debug    # dist/debug.html，测试用
```

每次构建都会用求解器把所有关卡解一遍，有解不开的关就报错。

## 测试

需要 Playwright 和 Chrome（路径写在 `test/play.js` 里）。

```
node build.js --debug && node test/play.js 390 844
```

## 目录

- `src/`：引擎、关卡、画法、游戏脚本；`spare-levels.js` 是撤下的关卡
- `tools/`：找关卡、查死路、文字版试玩等工具
- `test/`：自动打通全部关卡、截图
- `art/`：早期美术风格试验
- `playtest/`：文字版试玩说明

## 素材

- 音乐：贝多芬第七交响曲第二乐章，大提琴 John Michel，来自 Wikimedia Commons，CC 授权
- 标题字体：站酷快乐体（ZCOOL KuaiLe），SIL Open Font License 1.1，全文见 `src/fonts/`
