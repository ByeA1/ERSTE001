# Project A.R.M. 工程档案维护

当前为 R6 首版试制。项目于 2026 年 11 月 12 日立项，2026 年 12 月 16 日首批零件已下单，尚未装配。100 g 为提起目标。Project A.R.M. 沿用原项目名。网站开场取自 `content/projects.json` 的 `featuredProject`，终端展示编号为 003。原始档案导出仍使用 X-011。

## R6 资料与更新边界

- 整机图 `r6-assembly.webp`、机构图 `r6-face.webp`、`r6-truss.webp`、`r6-inside.webp`、`r6-motor.webp` 与打印件分解图 `r6-kit.webp` 由首版压缩包中的 `R6-总装-试配.STEP` 转网格后渲染。原文件 SHA-256 为 `16be037069f73ed175c15a3aaf7bd30c72bd179e1c61efac7de0ca45458e085a`。分解图仅展示 19 件打印件。网页固定石墨橙，按打印清单区分哑黑、浅灰与安全橙，无配色切换。
- 106 个组件实例及 0、12、13 mm 三姿态检查取自 R6 开发日志。组件实例与 STEP 导入实体不能混计。记录为三姿态静态检查，尚未覆盖全行程或实测。
- 工程档案交互采用日志中的孔口坐标，单位 mm。J1 的固定孔与动孔初始坐标为 (4.60, −5)、(3.65, 5)，J2 为 (3.65, −5)、(3.25, 4)。按顺时针转动，分别用 −15° 和 0° 起始跨距减去当前跨距。两项先相加再取三位小数。余量按 12 mm 减去合计计算，仅用于三指同步、差动居中的近似。已对照 J1 和 J2 绳路 CSV 全部 562 行。关节间隙另用 Ø0.6 mm 直绳假设，实购 Ø0.55 mm。下单与装配、标定、抓取验证应分开更新。
- 下次更新时先核对直脚扭簧、销轴与首件记录。采购文件、订单、原始模型和计算包均保留在站外。项目页只引用 R6。12 月 13 日评审属于 Juniper D，`arm.bin` 仅在工程档案的「前版评审」展开时载入，数据不可作为 R6 结果。三种早期造型已退出项目页。

## V1 / R6 连续滚动展示（2026.12.17）

保留终端项目 003 的两个入口。产品页 /cases/arm/index.html 与工程档案 /cases/arm/engineering.html 各自独立。旧链接 #motion 落在完整爆炸位，#process 指向铺散位，#architecture 进入腕部，#validation 到尾帧。工程档案可用 #eng-differential、#travel、#assembly、#issues、#tests 等锚点。工程档案按需展开的历史模型只属于 Juniper D。

### 维护与复现

- 展示文案在 scripts/arm-show.mjs，档案正文及生成器在 scripts/build-arm-pages.mjs，旧评审数据来自 content/arm-issues.mjs 与 content/arm-review.json。执行 node scripts/build-arm-pages.mjs 和 node scripts/build-arm-pages.mjs --check。接着 npm run build。Vite 为两个页面注入全站工具栏，宿主 iframe 复用终端本身的工具栏。
- 展示页独立使用 rolling.css、rolling.js、r6-scene.js，借用站点中的 Three.js r183 库和共享帧率限制器。进度只读取 #scroller 的原生纵向位置，9 屏或 11 屏。无播放时钟，停止滚动即停止渲染。41.5% 到 44.5% 用印刷色遮罩切换两套姿态。62% 到 72% 为平铺到爆炸的直接插值，72% 到 77% 保持爆炸位。拆装只表示结构关系。
- 以仓库原有 r6-bodies.bin 为几何基准。Python 3 + NumPy + SciPy 运行 python scripts/arm-rig.py 校验网格摘要并生成 parts.json、motion.json 和 assembly-steps.json。坐标为 (X, −Y−20, −Z) mm。装配变换为单位矩阵，平铺为位移加四元数，爆炸位为该实体各通道偏移之和。98 个网格实体按驱动、腕架、指组、差动、回位和标准件分六区，数量和分组用于展示。保留原始 106 个组件实例、19 件打印件的不同口径。
- node scripts/pack-arm-r6.mjs assembly.glb 从原网格派生移动版及可交换 GLB。GLB 根节点按 0.001 转成米，节点为展示用分组，共用原装配坐标系，未恢复 SolidWorks 特征树或配合。移动版与软件渲染使用同一组 98 个实体和轨迹。GLB 无需放入 public。请勿发布原生 CAD。
- R6 的开指位由手指铰轴与远节轮廓反算。演示圆柱直径 30 mm，沿 X、Z 偏置 7、2.5 mm。先给定闭合耦合关系，由指垫径向间隙求首触。接触后允许远节继续弯曲，反算近节角，按两段孔口间直绳缩短估算三路位移。拉叉平移与两级杠杆角按三路竖直投影匹配。二级使用一级的随动坐标，主轮按 12 mm 示意有效半径收绳。导向、锚点、扭簧和接触均有简化，未验证绳长闭合、摩擦、弹性、静力平衡、全程干涉、实际装配可行性与持载。不能用作实机控制指令。
- 页面技术资料只读。原版资料和站外校核来源见上。两页共用原有中英文支持。档案保留 reader.js 与 arm.css，另有打印样式。Anton 仅使用拉丁字符，许可见 anton-OFL.txt。

## 前版证据与限制（2026 年 12 月 13 日）

- 评审依据为 `ARM_Engineering_Review.pdf` 和 `ARM_Review_Evidence.zip`。报告中的约束、静态检查、运动抽样及扭矩估算各有适用范围。静态结果只适用于 `ARM_Juniper_Truss.step` 的保存姿态。7,021 是筛查的配对总数，包围盒初筛后仅对必要的配对求交。
- 图表的 83 个点来自 `data/travel.csv`。横轴依次为演示姿态，纵轴为腕侧增量减去指内缩短。A、B、C 对应 Finger1、Finger3、Finger2。逆算值来自 `data/inverse.csv` 的首组假设。两种收绳量都不能直接设为控制参数。
- 越界图使用 `ARM_Test_16deg.step` 的掌盘和二级杠杆。沿 X = −20.5 mm 取剖面，截面绕 (Y, Z) = (0, 19) 旋转。红色区域表示截面重合，20.40 mm³ 使用三维实体求交体积。另一个绕线轴与掌盘的碰撞不属于这对零件。图示的 +16° 是指定的极限检查姿态。
- 原有 `arm.bin` 与 Juniper 方案交付文件相同。`face.webp` 使用该版整机渲染，`form-*.webp` 来自 `ARM_Form_Renders.zip` 三个外观方案的 main 和 front 图。几何、配合和材料尚未定型。网站不托管原始设计文件、工作报告或试件 STEP。
- 复现数据时，使用已安装 CadQuery 的 Python 环境执行 `python scripts/export-arm-evidence.py <资料目录>`。同一目录下需有上面列出的 PDF、证据包及两个 STEP。脚本校验整机摘要、证据包与本地文件的一致性，重新导入并检查实体有效性，导出剖面和原表采样。脚本没有重新运行全面碰撞筛查。
- 新版模型先独立复核。更新源文件摘要、零件名、剖面坐标、姿态及断言，同时核对正文、图表量程、关键读数和档案摘要。保留旧版结果的日期与适用范围。台架、实物样机、负载与温升数据需附对应试验条件和记录。

## 验证

node scripts/check-arm-poses.mjs 校验两套几何、边界、接触与十轮往返。npm run preview 后可运行 node scripts/check-arm-archive.mjs。需本地安装 Playwright，可用环境变量 REVIEW_ORIGIN 指定地址，REVIEW_BROWSER 指定 Chromium 可执行文件。REVIEW_DIRECT_ONLY=1 仅检查直接打开的案例和档案。生成静帧另需 Python Playwright，运行 python scripts/export-arm-frames.py，完成后重新构建。
