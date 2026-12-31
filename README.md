# ClearSpring R2 review-ready navigation / 修订候选

- [R2 五项验收与可读文件入口](R2/README.md)
- [R2 Solver 求解者](R2/solver-task/README.md) · [R2 Evaluator 教师专用](R2/teacher-evaluator/README.md)
- 下面的 R1 导航是保留的原正式交付版本。R2 是已做独立内部复验的修订候选，未在爪寻重新提交或被买家验收。
- 教师目录含参考答案、判分及实际轨迹，**不要发给求解者**。目录分隔不是访问控制；若平台要求保密须按其认可方式提供。

---

# 清泉滤阵 · ClearSpring — ClawHunt #15340
本件为指定原生Canvas中等非战斗策略防溢出小游戏的实际交付候选。买家请按角色选择文件。本仓库中的教师与学习者目录只做内容角色分离，不表示访问权限隔离；不要把参考答案、评判器或完成轨迹发给求解Agent。

## 两个正式可解压包
- [Solver任务ZIP（不含答案）](ClearSpring-Solver-Task.zip) — SHA256 `500e5ee7c0df8a255d36310093d68f58a5b333dfb73c7b41b5e6dbdfb2760022`。仅原始需求、起始工程、离线环境和许可。
- [Evaluator参考与验收ZIP（含答案）](ClearSpring-Evaluator-Reference.zip) — SHA256 `9aa08f0599f78e416fc1a5e79c0d3116310705f985b5b473163115c66da368c4`。含完整参考、真实独立测试及实际Agent操作记录。

## 独立可浏览入口
- [交付摘要及逐项实测](DELIVERY_SUMMARY_FOR_BUYER.md) · [公开文件SHA256](PUBLIC_FILE_SHA256.json)
- [原始平台需求](solver-task/ORIGINAL_REQUIREMENTS.md) · [详细原始需求](solver-task/brief.md) · [无答案starter](solver-task/starter/index.html) · [求解环境](solver-task/RUN-SOLVER.md)
- [教师参考/验收导航](teacher-evaluator/README.md) · [原生可玩的参考HTML](teacher-evaluator/reference/index.html) · [实际核心](teacher-evaluator/reference/core.js) · [可执行验收脚本](teacher-evaluator/grader/verify.cjs)
- [教师运行说明/复验命令](teacher-evaluator/RUN.md) · [实际验收映射](teacher-evaluator/ACCEPTANCE_MAP.md) · [AI真实试玩与rubric](teacher-evaluator/PLAYTEST.md) · [来源授权](teacher-evaluator/SOURCES.md)

教师目录是完整ZIP的关键可浏览子集，权威全部文件和严格清单在ZIP。原生游戏应解压后用本机Chrome file://打开，无需外网，不把GitHub源码页当作已运行实例。
