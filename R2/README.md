# 清泉滤阵 / ClearSpring Defense — ClawHunt #15340 R2

**内部备发布目录，尚未公开或重交。此目录确实包含 Solver 与 Evaluator 两种角色的材料。** 两个正式可解压包与 R2 私有候选完全相同；本目录只提供便于网页读取的逐文件镜像，不改变原始代码、测试结果或任何内包。不要把教师答案、判分器、完整轨迹或截图分给求解者；目录分隔不等于访问控制。若平台不允许公开教师参考或有私密交付要求，须按平台认可的受限形式交付。

## 两个角色入口
- **Solver（求解者）：** [Solver ZIP](ClearSpring-R2-Solver.zip) · [题面](solver-task/brief.md) · [原始公开需求](solver-task/ORIGINAL_REQUIREMENTS.md) · [未完成起始工程](solver-task/starter/index.html) · [原生环境](solver-task/RUN-SOLVER.md) · [原创素材规范](solver-task/ART-DIRECTION.md) · [许可](solver-task/LICENSE)。
- **Evaluator（教师专用，含答案）：** [Evaluator ZIP](ClearSpring-R2-Evaluator.zip) · [复验导航](teacher-evaluator/README.md) · [可玩的原生Canvas参考](teacher-evaluator/solution/index.html) · [同模型的浏览器验收](teacher-evaluator/tests.html) · [真实实测证据](teacher-evaluator/evidence/DEVELOPER_RUN.md)。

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
- [变更记录](teacher-evaluator/CHANGELOG.md)：保留原 R1 视觉、素材、原始交付不变，恢复正式中标承诺的十格、真实曼哈顿范围、500ms、波次输入及顺序。
- [实际参考测试 31/31](teacher-evaluator/evidence/REFERENCE.json)；[另一实现 31/31](teacher-evaluator/evidence/ALTERNATE.json)；[未完成 starter 正确拒绝](teacher-evaluator/evidence/STARTER-REJECTED.json)；[9/9 故错正确拒绝](teacher-evaluator/evidence/NEGATIVE.json)；[真实开发测试记录](teacher-evaluator/evidence/DEVELOPER_RUN.md)。
- [桌面原生Canvas覆盖](teacher-evaluator/evidence/desktop_ranges.png)，[另一布位胜局](teacher-evaluator/evidence/alternate_win.png)，[真实失败](teacher-evaluator/evidence/desktop_loss.png)，[键鼠同态](teacher-evaluator/evidence/keyboard_win.png)，[浏览器测试页面](teacher-evaluator/evidence/tests_html.png)，[22 颗实际分流 CSV](teacher-evaluator/evidence/AI_SORT_EVENTS.csv)。
- 以上为冻结 R2 的真实开发测试证据，不是平台验收或买家确认。独立审核结果由后续流程验证；本目录没有公开、提交或更新任何订单。

## 完整性
- Solver ZIP SHA256: ab2878c4541fa70a9bece108829e6bdd24ff07ede3204e9bef29dc41bf54a037
- Evaluator ZIP SHA256: fa9f537ed9bf8dde23648d26137e4486786965c071acb243c26d2c20df17d3d0
- [Solver内部清单](solver-task/MANIFEST_SHA256.json) / [Evaluator内部清单](teacher-evaluator/MANIFEST_SHA256.json) / [备发布镜像全部文件清单](R2_MIRROR_SHA256.json) / [新增镜像变更记录](MIRROR_CHANGELOG.md)。
