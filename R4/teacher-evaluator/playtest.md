# Agent试玩与0/1评分（Evaluator-only）
以下仅教师可见。真实试玩为本项目R4开发者在隔离Chrome使用实际鼠标、按键和触控进行，不是人类主观评分或买家验收。证据见新执行的 evidence/BROWSER.json 与截图（路径由BROWSER.json明确记录）。从空白初始新目录打开solution/index.html。
黄金路线：P1建B、P2建A；每波开始后暂停/逐步观察；W1分流B1、5/A6、10，结束4点；用3点升P1；W2 B1、2、3/A8、10、12，结束7点；用3点升P2；W3 A4..9/B7..12。需查看账本、站范围和累计计数，而非只看最后数字。末值22分流、0漏、清晰度3、16点。按重放比较相同状态；重置。另将B放P2/A放P3，使用相同升级顺序，第一珠实际t4/x4而非t1/x1；说明布位影响实际分流点与时刻。再以P2 B/P3 A不升级，出现真实败局；不要据此宣称仅交换位置一定导致失败，原始固定规则下两色都升级可存在其他成功布局。检查窄屏及触控。
|项|1分（全满足），否则0|证据|
|---|---|---|
|P01|实际十格，P1、P2、P3精确覆盖及端点排除，选择不同范围真实变化|REFERENCE.json；desktop_ranges.png|
|P02|同色、FIFO、重叠站顺序、唯一分流|REFERENCE.json；BROWSER.json|
|P03|t+2/t+1正确、升级成本和每波恢复|REFERENCE.json；BROWSER.json|
|P04|非法、占位、钱不足、运行施工拒绝且状态不变|REFERENCE.json|
|W01|固定输入和清空门槛、推进漏过顺序|REFERENCE.json；BROWSER.json|
|W02|三漏归零、失败仅一次、剩余冻结、终局锁|REFERENCE.json；desktop_loss.png|
|W03|全波清空且核心>0、一次胜利|REFERENCE.json；desktop_win.png|
|E01|逐项黄金路线和每步守恒、最终22/0/3/16|REFERENCE.json；AI_SORT_EVENTS.csv；desktop_win.png|
|E02|等预算异布位真实分流时间/格差异，以及另一配置失败|BROWSER.json；alternate_win.png、desktop_loss.png|
|T01|真实500ms、暂停不推进、单步+1、重放相同、重置|REFERENCE.json；BROWSER.json|
|UI01|键鼠等价、两尺寸可玩、颜色有文字形状、tests.html离线实际打开，0网络和错误|BROWSER.json；keyboard_win.png、mobile_board.png、tests_html.png|
总计11分。不可运行、答案混入Solver、许可证缺失、真实结果不符合时，不得仅凭累计分数判交付。请复验独立候选；开发者测试不是独立最终验收。

R4美术附加观察（不替代上表规则判据）：规划图、活动珠、分类光线、升级站造型、核心清晰度与不同站位的真实覆盖区均可辨；[规划](evidence/desktop_planning.png)、[活动](evidence/desktop_wave_active.png)、[反馈](evidence/desktop_sort_feedback.png)、[辅助状态](evidence/SUPPLEMENTAL.json)。不将示范截图当作正式买家验收。

## R4 新玩家体验与真实动效证据
[首屏任务和操作](evidence/onboarding_start.png) · [实际地图点击建站](evidence/onboarding_ready.png) · [波一完成](evidence/wave1_complete.png) · [升级](evidence/wave1_upgrade.png) · [手机地图触控](evidence/mobile_map_touch.png) · [第一分钟实测8/8](evidence/R4_FIRST_MINUTE.json) · [活动纸珠同一tick连续帧](evidence/motion_04.png) · [真实分类同一tick分流动画](evidence/sort_motion_05.png) · [分类8帧与核心事件](evidence/SORT_MOTION.json)。动态呈现不改变核心。原题规则仍为非战斗分类策略，无音乐或声音。
