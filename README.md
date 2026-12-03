# 周日 23:59

中文校园视觉小说。六段空闲时间，一份课程报告。故事和活动均为虚构。

## 开始试玩

在 Mac 上双击本目录的 `index.html` 就能打开游戏。也可以在 VS Code 打开项目，使用终端执行：

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

在浏览器访问 <http://127.0.0.1:8000/>。推荐使用这个方式测试存档与链接复制，因为浏览器对直接打开本地文件时的存储和剪贴板权限处理各异。游戏无需安装依赖。

每个浏览器、配置文件及访问地址有独立的本地存档。向同学分享时，可将 `index.html`、四份 CSS、`js/` 和 `assets/` 一起放上静态网页托管，再复制部署后的地址。PNG 海报可直接下载，支持的设备也可长按图片保存。

故事中的课程截止时间是周日 23:59，角色为报告预留的最后一格是周五 21:59—23:59。六个可选时段之外的上课、三餐和正常睡眠由故事略过。

## 对话操作

新开局可以选「重点剧情」或「完整剧情」。重点剧情保留 18 段日常，铺垫和选项同屏；完整剧情有 31 段日常，逐句阅读。两种模式都包含六个主事件、排程和 DDL 战斗。键盘可用数字 1 / 2 / 3 选择重点剧情选项，空格或回车继续。日常选择会消耗本幕的机动时间。投入更多时间可推进学业、事务或关系；省下至少 5 分钟可恢复 1 点精力，超时则会占用休息。手账记下具体用时。主行动和周五拖拽排程各有自己的时段。“手账”可查看本幕已读台词及日程。刷新后可从当前台词继续。旧存档可以继续；新版计时从下一个完整日常时段起生效。结局海报的「重排周五傍晚」会保留之前的选择，从排程重玩。

## 周五傍晚排程

早八可以去，也可以翘课补觉。作业可以自己做，也可以让 AI 代写后直接交。两次选择带来的精力、学业和报告准备变化，会在周五傍晚排程时兑现。答疑和重算分别能填补两个缺口。

把 6 张任务卡中的 3 张排进三个各半小时的时间格。答疑只赶得上第一格，林栀第二格在大礼堂取票，C 楼布展前两格都有人。可拖拽、对调，或者点卡片再点时间格。确认后影响今晚精力、学业、人际经历和报告进度。

## 大战 DDL

第六幕选完报告方案并读完回应后，就能进入纸团怪小游戏。按住屏幕左右键、方向键或 A / D 移动，点击「专注击」或按空格回击。地面预警标出了落点，先躲开再靠近用技能。专注击冷却 2.1 秒。

前五幕的提纲、核对笔记和协作记录越少，纸团怪开场体力越高。开战后每 8 秒提升一次拖延强度，预警更短、范围更大、伤害更高。暂停、离开页面和刷新会停住战斗，继续游戏后可以从暂停处接战。战斗结果记入手账，课程报告根据前面的选择和排程算进度。生命耗尽后可看完 10 秒游戏内广告满血复活，也可选择「游戏失败」，直接获得「ddl之敌」称号与结算海报。

## 小组维护

| 文件 | 负责的内容 |
| --- | --- |
| `js/events.js` | 六回合时间、选项规则、数值和反馈旁白 |
| `js/story.js` | 31 段有回应的日常事件及前情回响 |
| `js/dialogue.js` | 角色、逐句台词、18 条选择分支及前情回响 |
| `js/rules.js` | 时间和数值结算、DDL 快照、结局判定、版本化存档恢复 |
| `js/endings.js` | 报告措辞、结局文案，以及按实际记录挑选代表经历 |
| `js/planner.js`、`js/planner-view.js` | 排程规则、卡片与拖拽操作 |
| `js/battle.js`、`js/battle-view.js` | DDL 战斗规则、绘制与触控键盘操作 |
| `js/art.js` | 五款 Canvas 可导出海报 |
| `js/game.js` | 页面流程、存档调用、动画、导出与分享 |
| `style.css`、`dialogue.css`、`battle.css`、`planner.css` | 基础组件、视觉小说分镜和响应式界面 |
| `assets/` | 原创封面、六张分镜背景、四张角色立绘 |
| `tests/routes.cjs`、`tests/battle.cjs`、`tests/story.cjs`、`tests/planner.cjs`、`tests/time.cjs` | 主线结算、战斗、剧情存档和排程校验 |

修改数值、选项或判定规则后，可以运行 `node tests/routes.cjs`。战斗调整后运行 `node tests/battle.cjs`。两组校验都直接调用浏览器使用的规则代码。

## 清华校园细节参考

本作的班级、课程、活动档期、角色和事件为虚构。场景使用清华公开资料中能核对的校园细节。

- 男生节（11 月 12 日）是学生文化传统。本作的小礼物、写卡和合照是这个班自己的安排。见[清华大学图书馆的节日活动](https://lib.tsinghua.edu.cn/gk/qgzxfd/tshdd/ldjnds.htm)、[水工班级回顾](https://www.civil.tsinghua.edu.cn/he/info/1103/1766.htm)、[经65班的班级活动记录](https://www.sem.tsinghua.edu.cn/info/1022/3494.htm)。
- 院系学生会生活权益工作可以收集日常问题、整理反馈和提案。见[日新书院的生权反馈记录](https://www.rxc.tsinghua.edu.cn/info/1033/1147.htm)、[建设管理系本科生学生会](https://www.civil.tsinghua.edu.cn/cm/xgyd/xszz/bksxsh.htm)。
- 紫荆学生区的联合招新和 C 楼活动室预约来自[清华新闻网的秋招报道](https://www.tsinghua.edu.cn/info/1660/121640.htm)、[紫荆书院手册的场地章节](https://zijingcollege.tsinghua.edu.cn/en/images/Student_Handbook.pdf#page=29)。游戏里的摄影小展是独立的虚构活动。
- 第一节 8:00、网络学堂作业和荷塘雨课堂的参考资料是[秋季学期效率手册](https://learning.tsinghua.edu.cn/__local/F/B0/B2/7F06C69DEF1735C1C0C295375A2_0C0D75CC_37EA1EB.pdf#page=9)、[紫荆书院手册的学习平台章节](https://zijingcollege.tsinghua.edu.cn/images/Student_Handbook.pdf#page=29)。签到出现在故事里指定的那门课。
- 北馆预约座位、桃李园夜宵和大礼堂放映分别参考[清华大学图书馆座位管理](https://seat.lib.tsinghua.edu.cn/home/web/f_second)、[校园生活手册餐饮章节](https://is.tsinghua.edu.cn/guojixueshengxuezhexiaoyuanshenghuoshoucezhongwenban.pdf#page=13)、[清华大礼堂场馆介绍](https://www.hall.tsinghua.edu.cn/column/cdzl_dlt)。
