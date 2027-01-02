# R1 → R2 必要修订记录
原交付仓库：https://github.com/textpixellotto/clearspring-canvas ，固定提交6d5a04989e2a98cf1587eeb3f57e30797a786cf6。原Evaluator ZIP SHA256 9aa08f0599f78e416fc1a5e79c0d3116310705f985b5b473163115c66da368c4；原Solver ZIP SHA256 500e5ee7c0df8a255d36310093d68f58a5b333dfb73c7b41b5e6dbdfb2760022。本次仅创建新私有候选；未改变原提交或平台状态，未宣称买家接受。

|原不符合/欠缺项|R2必要修正|为什么改|
|---|---|---|
|五格通道、三个站同范围|固定10格、P1(2,1)等曼哈顿范围，画布真实显示|原中标R1/P01，恢复塔防的空间布位核心|
|900ms自动计时|500ms自动计时|原中标R2|
|先推进/漏后生成/分流，且跨波deadline继承|生成→分流→推进→出口，开始波次站恢复|原中标R2|
|旧生成时刻与原承诺偏移|恢复三波4/6/12的原时间|避免改变原需求；满分22/0/3/16及原逐波时刻实际重现|
|core.js和完整参考放reference/，未有可在浏览器双击的tests.html|按原方案恢复solution/、本地levels.js/model.js、levels.json和tests.html共用模型|原交付格式；旧评分原则保留，剔除与错误5格合同相绑定的预期并重测|
|缺少显式空间策略对照、独立授权文件和traceability.csv|同投入移位对照/错误防守实际失败，LICENSE、矩阵和新的真实证据|证据可见、题型匹配、许可可查|
保留不变：原始需求留档、R1原创纸珠/水色视觉和CSS原样、A圆/B菱、8点初始预算、建造4/升级3、FIFO逐珠、同刻站顺序、三波22颗、分流奖励和清晰度守恒、暂停/单步/重置/重放、非战斗无声音、file://无需外网、原始R1交付永久不动。旧浏览器截图/旧43项结果未贴成新证据。R2同一要求的补充回归承接R1核心测试的分组：P01路径与覆盖、P02颜色/FIFO/重复、P03冷却、P04无效/预算、W01波门槛、W02失败、W03胜利、E01完整轨迹与守恒、T01快照/重放/暂停/重置及混合动作。所有这些重新执行；实际UI也重新走完。

## R2 → R3: visual-only finish
Frozen basis: public R2 commit f5eb58d3d1d3b6c845e563914a4867ddc2be787b/R2; archived actual R1 pin unchanged. The preceding R1→R2 section is historical. R3 changes solution/index.html, style.css, ui.js only in runtime; all original model/levels, starter, core tests, official requirements and approved R2 bid criteria byte-for-byte unchanged. The new art uses folded mountains, water channel, original towers, beads and buckets, and visible sort feedback. No sound per approved R2 rule. New desktop controls fit 1280×800, mobile remains 390×844. Documentation and evidence freshly rebuilt.

## R3 → R4 付费体验修整（用户要求的私人候选）
R3 frozen complete candidate SHA-256 15b9451ff37a515ba4bd126df13f601a48341eb7bfce7238a9481b10dcb4cac5. Prior sections historical. Only three reference runtime files changed (index.html/ui.js/style.css); original model, input, all R2 tests, teacher-only boundaries, R2 solver and official brief unchanged byte-for-byte. Added direct map selection, state-based coaching, three-wave progress and next input, actual bead position interpolation in 405ms rendering interval between 500ms ticks, two-leg event-driven sort display, readiness rings, core leak feedback, win/loss overlay, landscape extra stone terraces, reeds and lamps. In pause/manual step/replay/reset no invented model state. Reduced-motion is supported. Fresh R4 browser 10/10 plus first-minute 8/8 and same-tick sort frames; all actual fresh evidence linked from README/ACCEPTANCE. No remote submission or buyer acceptance claim.
