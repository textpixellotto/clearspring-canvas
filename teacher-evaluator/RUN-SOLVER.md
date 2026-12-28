# Solver 任务包启动说明（不含答案）
1. 阅读 brief.md 的全部玩法、公开三波输入、核心API及验收编号。ORIGINAL_REQUIREMENTS.md 是平台原始说明。
2. 解压整个ZIP到新的可写目录。此包的 starter 只有空壳、原始输入和接口，故意显示 NOT_IMPLEMENTED。请在自己的 work 中完成，不修改交付的原始包。
3. PowerShell（普通本地权限）:
```powershell
if (Test-Path -LiteralPath .\work) { throw 'work 已存在，请使用新的工作目录' }
Copy-Item -LiteralPath .\starter -Destination .\work -Recurse
```
4. 用现代Chrome双击 work/index.html（file://）；开发使用UTF-8文本编辑器。无需服务器、npm安装、外部字体、账号或网络。浏览器必须有Canvas2D或WebGL和现代JS。
5. 可从Node.js 24运行核心基本加载检查：
```powershell
node -e "let c=require('./work/core.js');let s=c.createGame();console.log(s.phase,s.points,s.clarity);"
```
初态应该 plan 8 3；此小命令不是通关测试。要自己实现所有公开规则、真实Canvas、完整状态和replay。教师的独立可执行评分、参考实现和完整答案轨迹**不**在本包。实际提交自己的目录及启动/来源说明，勿提交伪造测试结果。
