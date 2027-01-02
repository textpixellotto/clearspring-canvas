# 官方验收映射

1. 完整题：ORIGINAL_REQUIREMENTS.md、brief.md、ART-DIRECTION.md、starter/、solution/、levels.json、README.md。
2. 可运行且可玩：evidence/BROWSER.json 真实浏览器10/10；tests.html同模型及Node 31/31；完整动作/CSV。
3. 两种验收：model-tests.js、tests.html、grader/verify.cjs；playtest.md 逐条0/1及截图。
4. 对应原始要求：BID_REQUIREMENTS_EVALUATOR.md、traceability.csv（每条测试列预期实际报告路径）、playtest.md。
5. 工程/素材来源和许可：SOURCES.md、LICENSE、ART-DIRECTION.md。全部原创AI辅助；R4原创纸艺山谷Canvas参考美术升级；无音乐或外部资源。见源码ui.js及新活动、分流、胜局截图。

R1–R5每项详细映射见 traceability.csv 与 evidence/REFERENCE.json；开发者自检，不是正式买家验收。

R4视觉补充验收：实际桌面1280×800常用控制可见，选中站高亮对应3格，建造站点显示两类真实形状及分流状态；活动纸珠位置与当前状态相符；390×844真触控无横向溢出。逐帧证据：[桌面规划](evidence/desktop_planning.png) · [活动珠](evidence/desktop_wave_active.png) · [分流](evidence/desktop_sort_feedback.png) · [移动](evidence/mobile_board.png) · [实际状态](evidence/SUPPLEMENTAL.json)。原题是非战斗策略分类塔防，不是枪炮战斗或真实设备仿真；若买家认为必须是传统战斗题，须另行确认范围，不能宣称本次视觉升级解决了类别分歧。

## R4 新玩家体验与真实动效证据
[首屏任务和操作](evidence/onboarding_start.png) · [实际地图点击建站](evidence/onboarding_ready.png) · [波一完成](evidence/wave1_complete.png) · [升级](evidence/wave1_upgrade.png) · [手机地图触控](evidence/mobile_map_touch.png) · [第一分钟实测8/8](evidence/R4_FIRST_MINUTE.json) · [活动纸珠同一tick连续帧](evidence/motion_04.png) · [真实分类同一tick分流动画](evidence/sort_motion_05.png) · [分类8帧与核心事件](evidence/SORT_MOTION.json)。动态呈现不改变核心。原题规则仍为非战斗分类策略，无音乐或声音。
