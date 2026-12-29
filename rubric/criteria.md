# 验收表 · 00380

逐行记录是或否。同行所有条件都成立才算是。每项一分，共 16 分。完整参考答案要求全部通过。实测文件供对照，复查时应换输入操作当前网页。页面无需逐像素一致。

| 项目 | 需求 | 输入 / 实现位置 | 复现动作与通过条件 | 证据 |
| --- | --- | --- | --- | --- |
| 视觉 1 | R01 | rooms、四张 SVG / index.html、stay.js 的 reset | 桌面首屏见山谷插画、三个不同房型图、当前房型勾选。更换后名称、面积、床型、景观、人数上限与输入一致 | desktop-1440.png，family |
| 视觉 2 | R02、R09 | calendar、nights / drawMonths、stay.css | 1440×900 时两个月水平并列，明细在右侧，确认按钮可见。月历周一开头，周末标色。起止有文字，中间夜有底线，余一间有圆点，售罄有文字和删除线 | desktop-1440.png |
| 视觉 3 | R04 | nights / showBill、locate | 初始间数加一。受限夜有可点击日期、数量和调整建议，日历对应格高亮，确认禁用。点提示可见该晚余量 | limited-1440.png、two |
| 视觉 4 | R09 | calendar / stay.css 窄屏规则 | 390×844 时两月上下排列，无水平溢出，底栏显示总价。跳到账单并滚到底，末行、确认与导出入口均可完整移至底栏上方 | mobile-390.png、bill-390.png、verify.txt 的 R09 坐标 |
| 功能 1 | R01、R03 | rooms / configure、Stay.quote | 改为 3 人触发超限，换阁楼后允许。房型切换保留抵离、间数和人数。人数与房间在 1–8 和 1–4 范围内独立调整 | capacity、family、verify.txt |
| 功能 2 | R02 | calendar / Stay.pick、configure | 第一次点选只设入住。再点同日或更早日重设入住。拖选 7 月 30 日到 8 月 2 日与先后点选两个日期的结果一致。可清空，日期未齐时无总价且不能确认 | empty、partial、restart、drag |
| 功能 3 | R04 | nights / locate | 两间时将日历向后翻一月，点击告警日期，须翻回 7 月并聚焦 31 日，提示余 1 间。试算金额保留，改回一间后解除限制 | two、verify.txt 的 R04 |
| 功能 4 | R05 | rooms、nights / Stay.confirm、receipt | 确认弹窗与原账单的房型、起止、间数、人数及合计相符。返回后可再次改动，重置恢复 v1 和初始行程 | receipt、editAgain、baseline |
| 功能 5 | R07 | events / Stay.confirm | 暂存变更不影响报价。无效确认不消耗事件。售罄事件使原选择保留且禁止继续，换有房的房型可成功。其它房型发生更新也须拦下首次确认 | pending、noConsume、sold、rescue、elsewhere |
| 功能 6 | R08 | calendar / locate、onkeydown | 日期区只有一个 Tab 停靠点。方向键左右一天上下七天，跨两月窗口后焦点落在正确日期，首尾不越界，回车和空格能选段 | keys、verify.txt 的 R08 |
| 功能 7 | R10 | 全部 JSON / download、check.py | 在无网络外部请求的干净目录启动。导出包含当前逐晚条目、按钮禁用状态、实际总价、版本与结果弹窗状态。独立校验器识别一分钱差错并返回非零 | actual.json、verify.txt |
| 定量 1 | R03、R06 | nights / Stay.quote | 初始三晚逐夜 32000、41000、39000 分，总计 112000 分，最低余房 1，可订。离店日零库存不参与计价或限制 | baseline、keys、west |
| 定量 2 | R03、R04 | 同上 | 两间试算 224000 分，只有 7 月 31 日不足。四晚一间 163000 分，只有 8 月 2 日不足。两者均拦截 | two、four |
| 定量 3 | R06 | calendar、nights / ordinal、Stay.quote | 9 月 30 日到 10 月 1 日仅一晚，合计 38000 分。6 月 1 日至 10 月 1 日恰为 122 夜。山景双床房默认日期一间 138050 分，两间 276100 分 | edge、editAgain、twin、verify.txt |
| 定量 4 | R07 | events / Stay.confirm | 调价后总计 112550 分，v2 首次须停留复核，第二次确认成功。补房后最低库存 2，两间可订 | repriced、repricedOK、restock、twoNow |
| 定量 5 | R03、R10 | 替换一晚价量 / Stay.quote | 将松林房 7 月 31 日替换为 [47725,4]，其余不动。一间 118725 分、两间 237450 分，均可订，最低库存 2 | newData、newTwo |

表中的函数在 reference/stay.js 与 reference/booking.js 中。证据名为 rubric/evidence/ 下的文件或 actual.json 的顶层键。程序校验金额、约束与状态，构图和文字可读性需对照截图和运行页面逐项判断。
