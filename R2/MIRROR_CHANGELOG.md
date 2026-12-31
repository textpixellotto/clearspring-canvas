# R2 可读镜像：仅新增的备发布文件
冻结的原私有候选不变，SHA256 75ba9480eda4b3735e1ca6d3c84a8a84f6965366d206f8c33a718ef5e65e2303。其两个内包原始字节和SHA256均未变化。
相对原外层候选，新增：
- README.md：官方5项的可点击文件索引、运行方式、角色边界；
- solver-task/：Solver ZIP 的逐字节全镜像（15个文件）；
- teacher-evaluator/：Evaluator ZIP 的逐字节全镜像（50个文件）；
- MIRROR_CHANGELOG.md：本记录；
- R2_MIRROR_SHA256.json：全部其他文件的SHA256、大小及来源，JSON清单不自哈希。
两个内包的校验脚本分别实测通过；复验全部65个镜像文件的字节与对应内包完全一致。答案、测试、参考及试玩记录只存在teacher-evaluator/和Evaluator ZIP内；不存在于solver-task/或Solver ZIP。目录分隔并非访问控制。无实际发布、推送、上传或重交；保留原R2内包结果，待独立审查。