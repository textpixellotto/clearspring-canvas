# 清泉滤阵 / ClearSpring Defense — ClawHunt #15340 R4

**R4私人参考升级候选，尚未重新提交。** R2 Solver原始ZIP和直接源码完全保留，R4 Evaluator是重新实测后的视觉升级；本综合包只供用户及授权审核人员。不要把教师答案、判分器、完整轨迹或截图分给求解者；目录分隔不等于访问控制。若平台不允许公开教师参考或有私密交付要求，须按平台认可的受限形式交付。

## 两个角色入口
- **Solver（求解者）：** [Solver ZIP](ClearSpring-R2-Solver.zip) · [题面](solver-task/brief.md) · [原始公开需求](solver-task/ORIGINAL_REQUIREMENTS.md) · [未完成起始工程](solver-task/starter/index.html) · [原生环境](solver-task/RUN-SOLVER.md) · [原创素材规范](solver-task/ART-DIRECTION.md) · [许可](solver-task/LICENSE)。
- **Evaluator（教师专用，含答案）：** [Evaluator ZIP](ClearSpring-R4-Evaluator.zip) · [复验导航](teacher-evaluator/README.md) · [可玩的原生Canvas参考](teacher-evaluator/solution/index.html) · [同模型的浏览器验收](teacher-evaluator/tests.html) · [真实实测证据](teacher-evaluator/evidence/DEVELOPER_RUN.md)。

注意：仓库的 HTML 源码链接用于查看；运行时须下载并解压对应包，按运行说明用本地 Chrome 直接打开 file://。不把 GitHub 文件预览冒充已运行游戏。

## 按官方五项逐条索引

| # | 官方验收标准 | 可直接读取的对应材料 |
|---|---|---|
|1|一道完整「塔防·浏览器原生 Canvas/WebGL」题；原始需求、起始工程/素材、环境、参考成品齐全|[原需求](solver-task/ORIGINAL_REQUIREMENTS.md) · [题面](solver-task/brief.md) · [开放素材规则](solver-task/ART-DIRECTION.md) · [10格地形和输入JSON](solver-task/starter/levels.json) · [起始](solver-task/starter/index.html) · [环境](solver-task/RUN-SOLVER.md) · [成品](teacher-evaluator/solution/index.html) · [等级/覆盖/规则核心](teacher-evaluator/solution/model.js)|
|2|参考工程在环境运行、可玩、可验收|[运行命令](teacher-evaluator/RUN.md) · [实际Chrome记录（10/10）](teacher-evaluator/evidence/BROWSER.json) · [桌面真实胜局](teacher-evaluator/evidence/desktop_win.png) · [窄屏](teacher-evaluator/evidence/mobile_board.png) · [参考核心实测](teacher-evaluator/evidence/REFERENCE.json)|
|3|可执行测试及 Agent 试玩 rubric|[浏览器 tests.html](teacher-evaluator/tests.html) · [共用模型测试](teacher-evaluator/model-tests.js) · [Node 验收](teacher-evaluator/grader/verify.cjs) · [真实试玩脚本](teacher-evaluator/grader/browser.cjs) · [Agent 试玩与0/1 rubric](teacher-evaluator/playtest.md) · [实际黄金路线动作/状态](teacher-evaluator/evidence/AI_PLAY_TRACE.json)|
|4|每项验收对应原始需求，有明确达标条件|[正式中标技术承诺摘录](teacher-evaluator/BID_REQUIREMENTS_EVALUATOR.md) · [验收映射](teacher-evaluator/ACCEPTANCE_MAP.md) · [逐条可检索 CSV](teacher-evaluator/traceability.csv) · [每条预期与实际](teacher-evaluator/evidence/REFERENCE.json)|
|5|工程及素材来源和授权说明|[来源与许可说明](teacher-evaluator/SOURCES.md) · [训练、评测、修改、分发授权范围](teacher-evaluator/LICENSE) · [原创图形规范](solver-task/ART-DIRECTION.md)|

## 实测与版本
- [变更记录](teacher-evaluator/CHANGELOG.md)：前半记录历史R1→R2规则修复；R4新原创画面保留R2全部规则、题面和起始工程，重新验证。
- [实际参考测试 31/31](teacher-evaluator/evidence/REFERENCE.json)；[另一实现 31/31](teacher-evaluator/evidence/ALTERNATE.json)；[未完成 starter 正确拒绝](teacher-evaluator/evidence/STARTER-REJECTED.json)；[9/9 故错正确拒绝](teacher-evaluator/evidence/NEGATIVE.json)；[真实开发测试记录](teacher-evaluator/evidence/DEVELOPER_RUN.md)。
- [桌面原生Canvas覆盖](teacher-evaluator/evidence/desktop_ranges.png)，[另一布位胜局](teacher-evaluator/evidence/alternate_win.png)，[真实失败](teacher-evaluator/evidence/desktop_loss.png)，[键鼠同态](teacher-evaluator/evidence/keyboard_win.png)，[浏览器测试页面](teacher-evaluator/evidence/tests_html.png)，[22 颗实际分流 CSV](teacher-evaluator/evidence/AI_SORT_EVENTS.csv)。
- 以上为最终R4源文件的重新真实开发测试证据，不是平台验收或买家确认。独立审核结果由后续流程验证；本R4目录没有公开、提交或更新任何订单。

## 完整性
- Solver ZIP SHA256: ab2878c4541fa70a9bece108829e6bdd24ff07ede3204e9bef29dc41bf54a037
- Evaluator ZIP SHA256: a1561886a2de7f2e83eca6aba17ef649950169b775b8ff1621f9ee9d0817136b
- [Solver内部清单](solver-task/MANIFEST_SHA256.json) / [Evaluator内部清单](teacher-evaluator/MANIFEST_SHA256.json) / [备发布镜像全部文件清单](R4_MIRROR_SHA256.json) / [R4视觉变更记录](teacher-evaluator/CHANGELOG.md)。

## R4新画面验收
[桌面规划](teacher-evaluator/evidence/desktop_planning.png)、[真实活动珠](teacher-evaluator/evidence/desktop_wave_active.png)、[分流反馈](teacher-evaluator/evidence/desktop_sort_feedback.png)、[桌面通关](teacher-evaluator/evidence/desktop_win.png)、[窄屏触控](teacher-evaluator/evidence/mobile_board.png)、[失败](teacher-evaluator/evidence/desktop_loss.png)，[实际截图对应状态](teacher-evaluator/evidence/SUPPLEMENTAL.json)。[实际素材清单](teacher-evaluator/ASSET-SOURCES.md)。参考非战斗分类塔防规则明确保持，若平台另要求传统战斗题型须另确认。

## R4 首分钟真实用户路径（开发者测试，不是客户验收）
[实际首屏](teacher-evaluator/evidence/onboarding_start.png) · [实际地图建站](teacher-evaluator/evidence/onboarding_ready.png) · [连续珠流帧](teacher-evaluator/evidence/motion_04.png) · [分类分流到桶](teacher-evaluator/evidence/sort_motion_05.png) · [波1完成](teacher-evaluator/evidence/wave1_complete.png) · [升级](teacher-evaluator/evidence/wave1_upgrade.png) · [移动端点击](teacher-evaluator/evidence/mobile_map_touch.png) · [首分钟8/8实测](teacher-evaluator/evidence/R4_FIRST_MINUTE.json) · [原Chrome10/10](teacher-evaluator/evidence/BROWSER.json) · [真实同tick分类帧](teacher-evaluator/evidence/SORT_MOTION.json) · [素材类别及授权](teacher-evaluator/R4_ASSET_MANIFEST.json)。
R3仅是历史冻结候选（SHA256 15b9451ff37a515ba4bd126df13f601a48341eb7bfce7238a9481b10dcb4cac5），R4保留同一R2规则和所有模型/测试，重新执行。
