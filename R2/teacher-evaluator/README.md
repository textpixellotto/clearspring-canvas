# R2 使用方法（Evaluator）
**仅将 Solver ZIP 提供给求解者。** Evaluator包含答案、测试、实际操作轨迹与控制样例。两个ZIP都要分别解压到新目录，勿把内置教师测试发给求解者。
- 双击 solution/index.html；真实 Chrome 桌面端，file://，无需网络。点击P1/P2/P3观察绿色覆盖、创建A/B、升级；开始本波后继续自动播放，暂停及单步，重放、重置。1/2/3选站、A/B建站、U升级、N开始、Space播放/暂停、右箭头/T单步、P重放、R重置；也可Tab/Enter使用原生按钮。支持触控。
- 双击 tests.html，在同一浏览器本地运行全部模型验收，逐行列期望、实际、PASS/FAIL。
- Node v24可运行同一验收：node grader/verify.cjs solution/model.js；替换路径可验候选；参考全过，starter应非零退出。
- 验证清单：python verify_package.py .（Python3.11以上，标准库）。
- 用隔离临时目录输出：node grader/browser.cjs ../fresh-browser （Windows默认Chrome路径，可第三参数指定chrome.exe）。只操作新建本地无界面浏览器，不接触正常浏览器账户；需要Node v24及Chrome。不要在包内产生报告；不要向客户分发浏览器临时profile、缓存和日志。
- node grader/verify.cjs grader/alternate.cjs（另一个实现也通过）；node grader/verify.cjs starter/model.js（未完成版本不通过）；node grader/negative.cjs ../fresh-negative（实测错误控制被正确拒绝）。
- 详见 playtest.md、traceability.csv、evidence。其中证据均为本次R2重新真实运行，非R1旧结果。内部开发自检不代表最终独立审核和平台验收。
