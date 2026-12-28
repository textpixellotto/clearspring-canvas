# Evaluator / Reference 包运行说明
**包含答案及测试，请勿整个发送给做题Agent。** 仅将独立 Solver ZIP 给学习者。

## 浏览器离线玩
解压到新目录后，直接用Chrome打开 reference/index.html。支持 file://；无需运行服务、账号、npm、网络和素材下载。实际验证用Chrome 159、Windows与 Node.js v24.24（核心本身不用Node即可玩）。点击P1/P2/P3选择站位，建设A/B；升级已有站；点击开始本波、自动播放/暂停、单Tick、重放或重置。初始8点，目标见 brief.md。确认A圆/B菱及文字，轨道/账本随真实游戏状态变化。快捷键1/2/3选站，A/B建设，U升级，N开始，Space暂停/播放，右方向键/T单Tick，P重放，R重置；Tab/Enter/Space也可使用真实DOM按钮，无法动作时核心拒绝。移动端可滚动并用触摸按钮。
START后自动推进约每900ms一个整数tick，暂停真实停止；暂停后单Tick恰走一格。重放真实记录的动作重新调用核心，核对结果/账本完全一致；不生成虚构进度。按失败状态Reset后可再玩。

## 验证文件完整性
从原样解压根目录检查：`python verify_package.py .`（Python3.11+，标准库，不需要额外包）。产出的报告临时文件应放包外。两个归档严格分离：Solver ZIP有公开需求和starter；Evaluator ZIP有同一公开文件/Starter及参考、评分/故错、真实证据。不要向做题者泄漏自动评分、答案或玩家操作轨迹。

## 真执行测试
PowerShell 在原样解压根目录运行：
```powershell
New-Item -ItemType Directory -Force ../bead-proof | Out-Null
node grader/verify.cjs reference/core.js --json ../bead-proof/reference.json
$env:CLEARSPRING_CORE_PATH=(Resolve-Path reference/core.js).Path
node --test grader/test_core.cjs
Remove-Item Env:CLEARSPRING_CORE_PATH
node grader/verify.cjs starter/core.js --json ../bead-proof/starter-rejection.json
```
参考实现应退出0；starter故意未实现，应由同一验收器以非零退出拒绝，不能将其结果列为参考失败。教师可把独立做题Agent的core.js路径替换为reference/core.js（应依相同公开API，Node CommonJS）。
实际故障对照（故意错误样品写进尚不存在的包外目录；不会修改参考实现）：
```powershell
node grader/run_negative.cjs reference/core.js ../bead-proof/negative-control
```
进一步实际Chrome UI验收使用Node v24+标准库、已安装Chrome（如未在常见安装路径，可把第三参数替换实际chrome.exe）。输出目录不得预先存在：
```powershell
node evidence/browser_playtest.cjs reference/index.html ../bead-proof/real-chrome
```
它启动**新的本地隔离Headless Chrome测试会话**，实际通过浏览器输入点击或键盘，不登录、不使用用户平日浏览器账户、不访问外网。文件url真开，截屏、浏览器错误、真实状态/重放及两个尺寸写到新目录。实际运行需要本机浏览器及连接本地CDP；自动脚本不会修改参考网页。

## 教师的复验与判分
先逐项看 ACCEPTANCE_MAP.md 和 PLAYTEST.md，再跑全部参考及候选测试；考查真实数值、实际步骤与画面，不只看最终总数。分摊分值对公开合同，故障及未实现starter必须失败。内部QA通过并不代表平台或正式买方已经验收。

### 另一个正确实现的公平性对照（教师专用）
评审脚本不是某一参考源哈希的匹配器。独立从公开合同新写的替代核心（不导入参考或判据）真实运行同一43/43。复查：
```powershell
node grader/verify.cjs grader/alternate-private/alternate.cjs --json ../bead-proof/alternate.json
node grader/replay_trace.cjs reference/core.js evidence/AI_PLAY_TRACE.json
node grader/verify_browser.cjs reference/index.html ../bead-proof/independent-real-chrome
```
替代源码仅供教师核对，不随Solver。最后一条命令的隔离Chrome测试输出含临时profile，不对外分发该profile，只有报告与截图。开发UI另一脚本可运行 `node evidence/verify-ui.cjs reference ../bead-proof/visual-dev`（新目录）；均需真实Chrome。
