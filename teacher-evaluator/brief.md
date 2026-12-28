# 清泉滤阵 · 彩纸珠分拣（B2 原生 Canvas/WebGL，中等）
**场景与目标**：微缩纸艺展的彩珠整理台，一条透明抽象传送轨输送蓝色圆珠 A 和橘色菱珠 B。买建同色分拣站、合理升级、避免纸珠从轨道出口掉落。原创非战斗分类/防溢出小游戏，不涉及武器、攻击、真实过滤或水处理设备技术。三波共22珠；挑战满分为22珠正确处理、0漏、清晰度3、最终16点。

**平台**：现代浏览器，原生HTML/CSS/Canvas2D或WebGL/普通JavaScript scripts，完全离线，直接file://打开。无需账号、服务器、网络依赖、框架、游戏引擎、购买素材或API密钥。Starter仅有外壳和公开输入，请真正实现可玩的游戏，不能只给静图/测试专用算法。

## 1. 场地与输入
路径五格x=0,1,2,3,4。x0为刚生成等待位置，x1/2/3是三个站**共同**的可分拣区，x4是出口，珠到达便泄漏并移出active，不能再排序。P1、P2、P3为共同区域旁3个有序站位，表示同刻操作优先级，不各自限制于一格。A应有A文字和圆形，B有B文字和菱形，而非只靠颜色。

公开三波输入如下，数字是本波生成时刻spawnLocal（非排序时刻），每波localTick=0起。唯一全局整数ID按波次、生成时刻，同刻A先B。
|波|生成A|生成B|总|
|---|---|---|---:|
|W1|5,9|0,4|4|
|W2|7,9,11|0,1,2|6|
|W3|3,4,5,6,7,8|6,7,8,9,10,11|12|

固定公开输入元组 [id,color,spawnLocal]：
- W1: [1,B,0],[2,B,4],[3,A,5],[4,A,9]
- W2: [5,B,0],[6,B,1],[7,B,2],[8,A,7],[9,A,9],[10,A,11]
- W3: [11,A,3],[12,A,4],[13,A,5],[14,A,6],[15,B,6],[16,A,7],[17,B,7],[18,A,8],[19,B,8],[20,B,9],[21,B,10],[22,B,11]

## 2. 规划、经济、分拣
- 初始plan、wave=completedWaves=globalTick=localTick=0、8点、清晰度3、三个空站、各计数/消耗0、active/events空、outcome=null。
- BUILD仅计划阶段，合法空槽及A/B，花4点，创建1级站（cooldown=2、nextReady=当前globalTick）。每站每tick最多分类1颗匹配色珠。
- UPGRADE仅计划阶段，合法已有1级站，花3点改2级（cooldown=1），保留已设nextReady。不能再次升级、拆除、换色或退款。错误阶段/非法动作/非法槽和颜色/占位/空槽/预算不足/满级均拒。失败不改输入或核心状态，包括时钟与事件。
- 每个ready站从x1..3的同色珠中取FIFO最早者：先比全局spawnTick升序，若相等按**数值ID**升序，不能受active原数组顺序影响。按P1→P2→P3逐个排序，前站取走后下一站不能重复；每站每tick最多1珠。t>=nextReady才ready，成功nextReady=t+cooldown。1级t1成功后t2未ready/t3 ready；2级t1成功后t2 ready。空候选不浪费冷却，全局时钟和冷却跨波保持。
- 每分类1珠+1点；漏珠不给点。全程 generated=active.length+sorted+leaked；points=8-buildSpend-upgradeSpend+sorted；clarity=max(0,3-leaked)。第三漏失败。

## 3. 真实时钟/严格tick顺序
START_WAVE只允许plan、未结束；wave+1、该波计数重置、localTick=0，globalTick不变，在x0生成该波local0所有珠，进入running；上一波不能留活动珠，站/钱/清晰度/全局tick继承。
一次TICK（仅running）或STEP（仅paused）：
1. globalTick/localTick各+1，已有活动珠x+=1。
2. 本tick所有到达x4珠移出并逐个记录leak；累计漏达到3时，仍结算此tick全部实际越界珠以守恒，清晰度0立即lost并一次loss事件，停止本tick后续生成及分拣，剩活动珠冻结。
3. 未失败则生成该波当前spawnLocal所有新珠x0（本tick不推进新珠）。
4. P1→P2→P3按上述条件取FIFO并移除、计分，成功后设冷却。
5. 本波全部输入已经生成且active为空才写一次waveEnd并completedWaves+1；前两波回plan、末波22均已结算且clarity>0时won并写一次win。0漏是满分；不达3漏可以普通完成。不得提前结束或重复奖励、开第四波。终局除RESET拒一切动作，不改变状态。
PAUSE仅running→paused；RESUME仅paused→running；STEP仅paused，完整执行一次tick，除自动plan/终局否则仍paused；TICK不允许paused。没有真实计时或随机数参与核心运算。UI仅running状态定期送TICK；暂停应停下整个游戏而非只停动画。RESET任意阶段全清新局（包括events、时钟和冷却）。

## 4. 公共API
核心core.js须同时支持浏览器window.ClearSpring普通script和Node CommonJS require('./core.js')；不依赖DOM/Canvas/timer，不读取Date.now或随机。导出：
- createGame() → 初始对象；
- dispatch(state,action) → {state,ok,reason}，纯数据不改入参。成功ok=true/reason=null；失败ok=false/reason为下述拒绝代码，state必须返回输入的同一对象引用且内容不变；成功返回新状态对象。
- snapshot(state) → 独立深复制可序列化；
- replay(actions) → {state,results:[{ok,reason},...]}，从新局重放相同序列包括拒绝，最终状态及事件完全确定；
- constants、WAVES公开配置/全部三波数据，不可被游戏修改。
动作：{type:'BUILD',slot:'P1',color:'A'}、{type:'UPGRADE',slot:'P1'}、{type:'START_WAVE'}、{type:'TICK'}、{type:'PAUSE'}、{type:'RESUME'}、{type:'STEP'}、{type:'RESET'}。未知/畸形拒绝。

状态至少含：
- phase plan|running|paused|won|lost，outcome null|win|loss；
- wave,completedWaves,globalTick,localTick,generated,sorted,leaked,points,clarity,buildSpend,upgradeSpend,waveGenerated,waveSorted,waveLeaked 非负数值整数；
- stations对象成员P1..3为null或{slot,color,level,cooldown,nextReady}；
- active数组元素{id,color,wave,spawnLocal,spawnTick,x}；
- events累计实际事件对象：type、wave、localTick、globalTick；spawn/sort/leak含id/color，sort含slot、level、cooldown、nextReady、pointsAfter，leak含clarityAfter，build/upgrade含slot，waveStart/waveEnd/win/loss按真实时机各出现。pause/resume对应合法动作。允许额外真展示字段，不许硬编码评分捷径。
- 必须导出 covers(x)：仅数值整数1,2,3返回true，其他（含字符串、非整数等）返回false；selectEligible(particles,station,globalTick)：只读纯函数，站不存在/未ready/无匹配候选返回null，否则返回满足规则的最早纸珠对象，不修改输入数组；invariantErrors(state)：返回违规诊断字符串数组，有效状态返回[]，结果不代替完整独立状态检查。

为让独立实现不因接口文字歧义失分，公开固定以下原因优先级及日志字段：
- 非对象/缺少字符串type → INVALID_ACTION；无效核心状态 → INVALID_STATE。合法RESET可新局。其余已终局操作 → TERMINAL_LOCK。合法阶段不存在的动作类型 → UNKNOWN_ACTION。
- BUILD：依次检查阶段 NOT_PLANNING、槽 INVALID_SLOT、颜色 INVALID_COLOR、已占 OCCUPIED_SLOT、预算 INSUFFICIENT_POINTS。UPGRADE：NOT_PLANNING、INVALID_SLOT、EMPTY_SLOT、MAX_LEVEL、INSUFFICIENT_POINTS。START_WAVE错误阶段 NOT_PLANNING，若没有可启动下一波则 WAVE_UNAVAILABLE。TICK/PAUSE要求running否则 NOT_RUNNING；STEP/RESUME要求paused否则 NOT_PAUSED。
- 所有事件共同含type,wave,localTick,globalTick。spawn/sort/leak另含id,color,spawnLocal,spawnTick,x；sort另含slot,level,cooldown,nextReady,pointsAfter；leak另含clarityAfter；build含slot/color，upgrade含slot。waveStart含planned(本波输入数量)；waveEnd含waveGenerated,waveSorted,waveLeaked,points,clarity；win/loss含generated,sorted,leaked,points,clarity。真实同刻按上述阶段和顺序记录；泄漏同刻按ID升序。pause/resume至少共同字段。允许额外展示字段。

## 5. 真正可玩UI
index.html直接离线打开；Canvas真画轨道、站位、彩珠、分类/溢出变化。点/触选择槽及颜色、建设、升级、开启波次、暂停/继续、单tick、重放、重置；显示预算、清晰度、波次、全局/本地tick、正确/漏、站等级/cooldown/ready、明确错误与终局。真实键鼠触控同一动作路径，DOM语义按钮可Tab/Enter/Space；建议在1280×800和390×844两尺寸都能操作；A/B文字和不同形状而非只用颜色。暂停停真实状态，重放走真实动作日志（含自动tick和拒绝动作），同序列结果真实可查；重置再玩。禁止仅靠隐藏按钮确保非法核心行为不发生。浏览器正常运行无外部请求。原创，不含武器/现实设备技术/未经授权资料。

## 6. 验收编号
|编号|原始要求|
|---|---|
|P01|x1..3均可覆盖、x0/4排除、路径真实推进/出口漏珠。|
|P02|颜色匹配、FIFO全局spawnTick+数值ID、P1→P3、唯一处理。|
|P03|1级t1成功→t3 ready；升级后t1→t2；跨波时钟；空候选不计冷却。|
|P04|非法/占位/预算/阶段等拒绝且原子不变。|
|W01|4/6/12计数，全部输入生成和活动珠结清才进波。|
|W02|三漏失败、清晰度0、终局锁；正确守恒。|
|W03|最终结束条件和奖励/事件各一次。|
|E01|完整三波原输入达22处理零漏、清晰度3、最终16点；全过程资金/守恒与处理时刻测验。|
|T01|暂停、真单tick、同一序列重放和新局重置。|
|UI01|原生Canvas、两尺寸、键鼠一致、A/B文字形状；实玩非静态。|

提交自己可运行的实现、启动说明、来源与可授权范围。教师保留参考答案、完整成功操作轨迹与私有评分程序；solver不应获得这些隐藏答案，但公开目标/数据/规则是充分的。
