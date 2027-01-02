# 清泉滤阵 / ClearSpring Defense · R2
原生浏览器 Canvas/WebGL 塔防开发题（B2，中等）；本题采用原创纸珠、水色背景与非战斗过滤站。

## 虚构委托与目标
清泉纸艺展的展台有一条固定通道，纸珠按三波进入。用有限的虚构建造点布置 A/B 分类站、选择覆盖范围、升级；防止漏过的纸珠到出口降低核心清晰度。A为蓝圆珠，B为橙菱珠，须辅以文字和形状。禁止真实设备技术、攻击、武器、个人资料。三波22颗，清晰度初始3，清空所有波且清晰度大于0才算胜利。满分目标22分流、0漏、清晰度3、剩余16点。不要硬编码满分路线。

## R1 布位、资源与分类
- 固定通道为 (x,0), x=0..9；x0入口，x9出口核心。P1=(2,1), P2=(5,1), P3=(7,1)，曼哈顿距离 ≤2（分别覆盖通道 x1/2/3、x4/5/6、x6/7/8）。
- 计划阶段初始8点；A/B站均4点；一个位置最多一个站，不能拆站或退款。点数不足、非法槽位/颜色、重复建设、运行/暂停施工，拒绝且输入对象、计数与事件均不变。每站每tick最多分流一颗颜色相同、在范围内的珠；按生成全局tick升序、数值唯一ID升序。P1→P2→P3按序处理，已被分流珠立即移出通道，只记一次、加1点，UI对应桶计数更新。
- 初级间隔2 tick；升级花3点且仅一次，间隔1 tick。t成功分流，下次可用t+间隔，当前tick≥下次可用才可分流。仅波间允许升级；升级不改变既有deadline，下一波开始各站恢复可用。

## R2 波次、模型与防线
固定500ms/tick，无外部时钟依赖的独立模型；显示和操作不得替代真实规则。每波本地tick从0开始，START_WAVE处理tick0，后续每次TICK/STEP使本地及全局计数+1。波间模型时钟不耗时；新波local=0在当前global时刻，站恢复可用。
每tick严格执行：（1）本地时刻生成珠于x0；（2）检查各站分流；（3）余珠x+=1；（4）抵达x9的珠移出并漏计，清晰度=max(0,3−漏数)；第三漏后失败、冻结其余活动珠及后续时钟。全部该波事件生成完且活动空才记一次waveEnd，前两波回规划，第三波清晰度>0且全部22颗已结算才记一次win。失败状态只允许RESET恢复新局，UI可重放已有账本。

|波|生成A|生成B|总数|
|---|---|---|---:|
|W1|2,6|0,4|4|
|W2|4,6,8|0,1,2|6|
|W3|0,1,2,3,4,5|6,7,8,9,10,11|12|

编号按波次、生成时刻、同刻A先B，从1递增至22。levels.json和levels.js公开相同数据。三波固定输入用于公平可重复比较；至少允许两种不同布位策略和失败重试。

## R3 资源与策略
每波前展示即将生成的颜色、时刻和数量；运行中显示剩余事件。可先规划、逐波升级或用第三站调整策略。实时显示各站覆盖、颜色、级别、当前可用状态、余点、清晰度、生成/活动/分流/漏过计数、波次、时钟、事件。每步均满足：生成=活动+分流+漏过；点数=8−建设花费−升级花费+分流数。

## R4 操作接口
本地经典脚本 levels.js、model.js 独立于Canvas/DOM。浏览器全局 window.ClearSpring 和Node CommonJS均须导出：
- constants、WAVES、createGame()、dispatch(state,action)、snapshot(state)、replay(actions)、covers(x,slot?)、selectEligible(particles,station,globalTick)、invariantErrors(state)。
- covers(x,slot) 精确本站覆盖；不提供slot则仅判断通道内可被某站覆盖的整数x1..8。无效槽位/非整数false。
- action 为 {type:'BUILD',slot:'P1',color:'A'}、{type:'UPGRADE',slot:'P1'}、{type:'START_WAVE'}、{type:'TICK'}、{type:'PAUSE'}、{type:'RESUME'}、{type:'STEP'}、{type:'RESET'}。
- dispatch返回{state,ok,reason}。拒绝返回原对象且ok=false，reason：INVALID_ACTION、INVALID_STATE、TERMINAL_LOCK、UNKNOWN_ACTION、NOT_PLANNING、INVALID_SLOT、INVALID_COLOR、OCCUPIED_SLOT、INSUFFICIENT_POINTS、EMPTY_SLOT、MAX_LEVEL、WAVE_UNAVAILABLE、NOT_RUNNING、NOT_PAUSED。成功返回新状态及null reason；RESET允许终局。PAUSE冻结真实时钟，STEP仅paused执行一tick且保持paused直至自动结算；RESUME继续运行；replay从新局执行完整动作（含拒绝）并返回{state,results}，状态及事件重放一致。snapshot深复制；invariantErrors有效返回[]。
- 状态字段：phase(plan/running/paused/won/lost), wave,completedWaves,globalTick,localTick,generated,sorted,leaked,points,clarity,buildSpend,upgradeSpend,waveGenerated,waveSorted,waveLeaked,stations(P1..P3→null或{slot,color,level,cooldown,nextReady}),active([{id,color,wave,spawnLocal,spawnTick,x}]),events,outcome(null/win/loss)。
- 事件共有字段：type,wave,localTick,globalTick；spawn/sort/leak有id,color,spawnLocal,spawnTick,x，sort再含slot,level,cooldown,nextReady,pointsAfter，leak含clarityAfter；build/upgrade含slot(建造另含color)；waveStart有planned；waveEnd有waveGenerated,waveSorted,waveLeaked,points,clarity；win/loss有generated,sorted,leaked,points,clarity。pause/resume只需共有字段。允许更多UI字段。

## R5 环境、呈现与交付
以原生 HTML/CSS/Canvas2D 或 WebGL、经典JS实现；现代Chrome直接file://打开，无需服务器、fetch、ESM、npm、网络、账号、游戏引擎、CDN、外部素材或声音。Canvas实际绘制10格、不同站的覆盖、纸珠通道与A/B桶、核心和位置；DOM按钮与键盘的逻辑等价；形状/文字可辨。窗口1280×800及390×844可操作。提交原创可运行版本、操作说明、代码/素材来源授权和必要证据。
starter/ 当前仅外壳、空白画布和公开输入接口，必须自行实现。不要向学习者发Evaluator测试和参考代码。
