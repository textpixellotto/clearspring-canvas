# 《清泉滤阵》正式候选验收说明 #15340
**实际中标项目履约R1候选。以下为真实内部检查，不是官方已验收或到账。**
## 交付角色（请不要把教师答案包发给做题Agent）
- ClearSpring-Solver-Task.zip：14,559 bytes，SHA256 500e5ee7c0df8a255d36310093d68f58a5b333dfb73c7b41b5e6dbdfb2760022。公开平台需求/具体题目、原始三波输入、尚未实现的starter、离线运行说明和来源；11个ZIP成员含清单，严格无答案。解压后将starter复制到work进行求解。
- ClearSpring-Evaluator-Reference.zip：7,127,228 bytes，SHA256 9aa08f0599f78e416fc1a5e79c0d3116310705f985b5b473163115c66da368c4。完整原生可玩Canvas参考、同一题目与starter、真正可跑验收脚本、另一个正确实现、故意错误对照、实际Agent试玩日志、评分rubric、截图和许可。109个ZIP成员含清单。Chrome直接 file:// 打开 reference/index.html。
- 独立可浏览的 brief.md、ORIGINAL_REQUIREMENTS.md、starter、reference/index.html/core.js/ui.js/style.css、grader/verify.cjs、RUN.md、ACCEPTANCE_MAP.md、PLAYTEST.md、SOURCES.md 以及关键真实证据都在上述对应角色目录，不仅只提供压缩包。
## 对齐原承诺
P01-P04：x1/2/3共同覆盖、x0/4排除，按spawnTick/数值ID FIFO、P1→P3，同色唯一，1级冷却2/2级1，非法动作原子拒。
W01-W03：4+6+12三波，第三漏即清晰度0锁败，末波完整结算且未失败时完成一次。
E01：实际默认满分，W1 B1/5 A6/10；W2 B1-3 A8/10/12；W3 A4-9 B7-12。globalTick34正确22/0漏/清晰3/16点，资金8-8-6+22=16；实际AI鼠标轨迹见 evidence/AI_PLAY_TRACE.json（44动作）和AI_SORT_EVENTS.csv（22真实处理行）。
T01/UI01：实际Chrome真实屏幕和输入，自动时钟暂停/单Tick/重放/新局；1280×800、1366×900和390×844；Canvas A圆B菱含文字，鼠标、键盘与触控实跑，0网络请求/JS异常。真实 UI 开发13/13及另一次独立7/7；整合另走了两次完整胜利和第三漏失败。
## 复验方法
解压教师包根目录，使用 Node.js v24+、现代Chrome、Python3.11+标准库（普通游戏不需要Node/Python）。输出放新包外临时目录。
```powershell
python verify_package.py .
New-Item -ItemType Directory -Force ../bead-proof | Out-Null
node grader/verify.cjs reference/core.js --json ../bead-proof/reference.json
node grader/verify.cjs grader/alternate-private/alternate.cjs --json ../bead-proof/alternate.json
node grader/verify.cjs starter/core.js --json ../bead-proof/starter.json
node grader/run_negative.cjs reference/core.js ../bead-proof/faults
node grader/replay_trace.cjs reference/core.js evidence/AI_PLAY_TRACE.json
node evidence/browser_playtest.cjs reference/index.html ../bead-proof/real-chrome
```
实际参考43/43 exit0、另一正确实现43/43 exit0、未作答starter2/43 exit1，九种故错真实拒；开发17/17另8错版拒。所有文件清单在全新解包重测前后严格匹配，角色共享的原始题目/starter字节一致，玩家包不含答案。无需网络、账户、付费资产或真实设备技术；可授权部分覆盖模型训练、内部评测分析、改写及改编出题。正式验收以平台/买方判定为准。

