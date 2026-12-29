# 复跑与反例

在根目录使用 Python 3.12 运行。网站和独立核验只需 Python 标准库及新版 Chrome。重新自动操作浏览器时另需 Node 和 Playwright。随附实测使用 Python 3.12.13、Chrome 159.0.8154.113、Node 24.16.0、Playwright 1.62.1。客户端不加载第三方脚本。

## 手工复现

先按 README 启动网页。点击顶部「重置」还原所有数据。以下每一行都从重置开始。金额单位为元，原始文件和下载状态用分。在每个节点，可通过页尾「模拟与导出」下载 stay.json，成功弹窗内则点击「下载本次状态 JSON」。

| 操作顺序 | 对应 case 顺序 | 可见结果 |
| --- | --- | --- |
| 初始 → 加到两间 → 将月份后移再点受限日期 | baseline → two | 1,120 可订 → 2,240 受阻，跳回 7 月 31 日余 1 间 |
| 点 7 月 30 日 → 点 8 月 3 日 | partial → four | 等待离店日 → 1,630，8 月 2 日无房 |
| 加到 3 人 → 换阁楼 → 换双床并加到两间 → 确认 → 返回并减为一间 | capacity → family → twin → receipt → editAgain | 超员 → 可订 → 2,761 → 成功 → 1,380.50 且超员 |
| 模拟售罄 → 确认 → 换阁楼再确认 | pending → sold → rescue | 变更暂存 → v2 阻止确认 → 新房型成功 |
| 换山景双床 → 模拟松林售罄并确认 | elsewhere | 保留双床房，v2 需复核，无成功弹窗 |
| 模拟调价 → 确认 → 再确认 | repriced → repricedOK | 1,125.50，首次更新房态，二次成功 |
| 模拟增至 3 间 → 选两间 → 减为一间并确认 → 选两间 | noConsume → restock → twoNow | 不可订时不消费事件 → 最低 2 间 → 2,240 可订 |
| 清空 → 聚焦 7 月 30 日后回车、向右三次、空格 | empty → keys | 跨月后焦点仍在 8 月 2 日，三晚可订 |
| 月份后移 → 9 月 30 日至 10 月 1 日 | edge | 仅收一晚 380，不能选择更晚日期 |
| 月份前移 → 点 6 月 8 日、4 日、4 日 | restart | 仅 6 月 4 日入住，无离店日 |
| 清空 → 鼠标从 7 月 30 日拖至 8 月 2 日 | drag | 三晚 1,120 |
| 390×844，洛杉矶时区 → 清空 → 点同一对日期 → 进明细 | west | 三晚 1,120，日期与上海一致 |
| 在副本里仅把松林 7 月 31 日改为 [47725,4] → 刷新 → 两间 | newData → newTwo | 一间 1,187.25，两间 2,374.50，最低 2 间 |

单次导出可独立验证。以下用初始状态举例，将文件路径换成下载的位置。

```sh
python3 rubric/check.py --case baseline --actual stay.json
```

保留原版 input/ 作为校验依据。newData 与 newTwo 两例的替换值由验算器在内存中设定。其它用例读取原始表，并按各案例独立套用事件。校验器使用 Python 日期和整数分运算，不执行网页的 JS，也不从实测结果反推预期。它检查选择、各夜金额与余量、总价、最低库存、按钮和弹窗状态等。界面布局另外按判据目检。

## 自动复跑

已有可用的 Playwright 模块与 Chrome 时，无需下载。可选的自动化依赖可以在项目外安装，例如在上一级目录执行 `npm install --no-save playwright@1.62.1`。网页使用系统 Chrome。若已有对应版本的 Playwright Chromium，可用 `CHANNEL=chromium`。只运行网页或检查存档无需这一步。

第一个终端保持服务运行，第二个终端在根目录执行后三条命令。运行前确保 8000 端口空闲。换端口时同时修改服务端数字和浏览器命令的 PORT 环境变量。随附隔离复跑记录用的是 18662。

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

```sh
node rubric/browser.cjs ../playback
python3 rubric/check.py --actual ../playback/actual.json
python3 rubric/check.py
```

浏览器脚本启动独立上下文，操作页面控件，通过下载获取数据，读取实际渲染的总价、逐夜金额和按钮状态。替换输入通过浏览器拦截本地 nights.json 响应实现，原文件不变。输出到指定的新目录，保留原有证据。成功时有 26 个下载、8 档视口、零未捕获异常和零外部请求，独立计算输出 `PASS cases=26 mismatches=0`。

## 验算器反例

```sh
python3 rubric/check.py --negative
```

此命令在内存中故意给 baseline 的总额加一分。正确结果是退出码 1，并报告 `FAIL R03 baseline.total expected=112000 actual=112001`。核验日志最后一组的失败正是这项反例，之前两轮普通验算需均为零差异。运行不修改原始文件。

[逐步状态表](steps.md) · [浏览器原始下载集合](evidence/actual.json) · [隔离运行日志](evidence/verify.txt) · [受限夜](evidence/limited-1440.png) · [手机日历](evidence/mobile-390.png) · [手机明细](evidence/bill-390.png)
