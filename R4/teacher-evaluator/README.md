# R4 参考成品使用方法（Evaluator）
**仅将 Solver ZIP 提供给求解者。** Evaluator包含答案、测试、实际操作轨迹与控制样例。两个ZIP都要分别解压到新目录，勿把内置教师测试发给求解者。
- 双击 solution/index.html；真实 Chrome 桌面端，file://，无需网络。点击P1/P2/P3观察高亮的精确覆盖范围、创建A/B、升级；开始本波后继续自动播放，暂停及单步，重放、重置。1/2/3选站、A/B建站、U升级、N开始、Space播放/暂停、右箭头/T单步、P重放、R重置；也可Tab/Enter使用原生按钮。支持触控。
- 双击 tests.html，在同一浏览器本地运行全部模型验收，逐行列期望、实际、PASS/FAIL。
- Node v24可运行同一验收：node grader/verify.cjs solution/model.js；替换路径可验候选；参考全过，starter应非零退出。
- 验证清单：python verify_package.py .（Python3.11以上，标准库）。
- 用隔离临时目录输出：node grader/browser.cjs ../fresh-browser （Windows默认Chrome路径，可第三参数指定chrome.exe）。只操作新建本地无界面浏览器，不接触正常浏览器账户；需要Node v24及Chrome。不要在包内产生报告；不要向客户分发浏览器临时profile、缓存和日志。
- node grader/verify.cjs grader/alternate.cjs（另一个实现也通过）；node grader/verify.cjs starter/model.js（未完成版本不通过）；node grader/negative.cjs ../fresh-negative（实测错误控制被正确拒绝）。
- 详见 playtest.md、traceability.csv、evidence。证据均为本次R4参考源码重新真实运行，非旧结果，BROWSER.json 的 scope 字符串 R2 指相同规则合同。内部开发自检不代表最终独立审核和平台验收。

- R4全新画面证据： [规划](evidence/desktop_planning.png)、[活动纸珠](evidence/desktop_wave_active.png)、[分流反馈](evidence/desktop_sort_feedback.png)、[桌面胜局](evidence/desktop_win.png)、[390px触控](evidence/mobile_board.png)、[失败](evidence/desktop_loss.png)。[初始、波中与反馈对应状态](evidence/SUPPLEMENTAL.json)。
- [新素材源文件/授权](SOURCES.md)，[原始需求到新证据验收](ACCEPTANCE_MAP.md)，[本轮重新运行日志](evidence/DEVELOPER_RUN.md)。

## R4 新玩家体验与真实动效证据
[首屏任务和操作](evidence/onboarding_start.png) · [实际地图点击建站](evidence/onboarding_ready.png) · [波一完成](evidence/wave1_complete.png) · [升级](evidence/wave1_upgrade.png) · [手机地图触控](evidence/mobile_map_touch.png) · [第一分钟实测8/8](evidence/R4_FIRST_MINUTE.json) · [活动纸珠同一tick连续帧](evidence/motion_04.png) · [真实分类同一tick分流动画](evidence/sort_motion_05.png) · [分类8帧与核心事件](evidence/SORT_MOTION.json)。动态呈现不改变核心。原题规则仍为非战斗分类策略，无音乐或声音。

命令：node r4_first_minute.cjs NEW_OUTPUT_DIR；node r4_sort_motion.cjs NEW_OUTPUT_DIR；两者使用独立无界面 Windows Chrome，运行时不需要额外软件或网络，评测需要 Node v24。
