# 来源和权利说明
|路径|来源及授权|
|---|---|
|ORIGINAL_REQUIREMENTS.md|原R1仓库内的公开项目要求留档，逐字节保留；平台原文，仅作为履约依据。|
|brief.md, ART-DIRECTION.md|根据本单正式中标承诺修订的AI辅助原创虚构题面、图形规范。|
|starter|保留原R1原创起始骨架布局与CSS；更正10格占位、levels输入、模型接口；不含完整解或私有测试。|
|solution/index.html, ui.js, style.css|R4新原创AI辅助纸艺山谷美术与暗色游戏HUD；R2模型规则及覆盖、时序保留。ui.js函数shape/oval/gradient/palette/bead/tree/stone/fort/gate/shrine/bucket/draw为实际程序绘制；style.css及index.html为实际界面源码。自制资产不依赖外部照片、音乐、字体、付费素材或联网。源代码出处仅本项目。|
|solution/model.js, levels.json, levels.js|同一项目原创AI辅助规则，修复为中标承诺。无第三方素材、联网或真实设备。|
|model-tests.js, tests.html, grader|R2原封测试由R4开发者按官方验收矩阵重新执行的测试、另实现、故错和本地浏览器测试。隔离Chrome helper来自R1同一项目。|
|evidence|本轮新执行记录，真实Chrome与Node，合成游戏数据和截图；不含测试profile、凭证、用户桌面或浏览器私人标签。|
所有授权见 LICENSE。浏览器、系统字体、Node、Python仅是标准执行环境，不重新分发。

R4实际新证据：[开发测试记录](evidence/DEVELOPER_RUN.md)、[实际Chrome日志](evidence/BROWSER.json)、[新参考源码](solution/ui.js)、[样式](solution/style.css)、[HTML外壳](solution/index.html)、[新活动珠画面](evidence/desktop_wave_active.png)。背景、树、石、入口、核心、站塔、桶、两类珠、图标/范围线和反馈均为原创程序绘制（AI辅助），无需额外付费采购，不嵌入第三方图片或字库；系统fallback字体不被重新许可。原项目LICENSE许可用于训练/评测/修改/分发限于权利人持有的权利。

## R4 新玩家体验与真实动效证据
[首屏任务和操作](evidence/onboarding_start.png) · [实际地图点击建站](evidence/onboarding_ready.png) · [波一完成](evidence/wave1_complete.png) · [升级](evidence/wave1_upgrade.png) · [手机地图触控](evidence/mobile_map_touch.png) · [第一分钟实测8/8](evidence/R4_FIRST_MINUTE.json) · [活动纸珠同一tick连续帧](evidence/motion_04.png) · [真实分类同一tick分流动画](evidence/sort_motion_05.png) · [分类8帧与核心事件](evidence/SORT_MOTION.json)。动态呈现不改变核心。原题规则仍为非战斗分类策略，无音乐或声音。
