# 来源与许可

本目录是为题号 00380 新编的模拟委托。设计、编程、数据生成和验证由 AI 助手在本项目中完成。客栈和经营场景均为虚构。没有使用外部客户原稿、真实酒店库存、生产数据、付费素材、第三方模板或个人信息。

**使用许可 A**　就交付方有权许可的本题原创内容，允许接收方及其委托的处理方复制、存储、标注、拆分、组合、修改、改写、加工、制作衍生内容，纳入数据集用于 AI 模型训练、微调、验证、评测和相关开发，允许在上述范围内使用加工结果。此说明适用于下列全部文件，逐文件对应关系见 [manifest.json](manifest.json)。

| 文件或范围 | 形成方式 | 许可 |
| --- | --- | --- |
| README.md、brief/ 下两份委托、input/README.md | 根据旅客与前台的操作情境新编需求、变更和数据字典 | A |
| input/calendar.json、rooms.json、nights.json、events.json | 自设房型与季节，按日生成价格、余量，并单列边界案例和变更事件 | A |
| input/valley.svg、pine.svg、ridge.svg、loft.svg | 自绘路径、渐变、几何构件及程序化树群。未描摹照片，没有外链 | A |
| reference/index.html、stay.css、stay.js、booking.js | 本题独立编写的界面、内嵌线条图标、样式、交互和计价逻辑 | A |
| rubric/ 下的 Markdown、check.py、browser.cjs | 本题自编判据、对照、复跑说明、状态表与验证程序 | A |
| rubric/evidence/ 下的 PNG、JSON、TXT | 本题网页在隔离目录中的实际渲染、下载状态和命令输出 | A |
| SOURCES.md、manifest.json | 本说明及本次整理时生成的文件摘要清单 | A |

页面只使用设备上的系统字体。运行时浏览器、操作系统、Python、Node 及可选自动化工具 Playwright 均由运行者自行提供，未复制其程序、库代码、字体文件或安装包。各工具及名称的原有权利保留，授权范围限本项目交付内容。
