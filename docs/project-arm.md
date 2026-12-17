# Project A.R.M. 工程档案维护

当前为 R6 首版试制。项目于 2026 年 11 月 12 日立项，2026 年 12 月 16 日首批零件已下单，尚未装配。100 g 为提起目标。Project A.R.M. 沿用原项目名。网站开场取自 `content/projects.json` 的 `featuredProject`，终端展示编号为 003。原始档案导出仍使用 X-011。

## R6 资料与更新边界

- 整机图 `r6-assembly.webp`、机构图 `r6-face.webp`、`r6-truss.webp`、`r6-inside.webp`、`r6-motor.webp` 与打印件分解图 `r6-kit.webp` 由首版压缩包中的 `R6-总装-试配.STEP` 转网格后渲染。原文件 SHA-256 为 `16be037069f73ed175c15a3aaf7bd30c72bd179e1c61efac7de0ca45458e085a`。分解图仅展示 19 件打印件。网页固定石墨橙，按打印清单区分哑黑、浅灰与安全橙，无配色切换。
- 106 个组件实例及 0、12、13 mm 三姿态检查取自 R6 开发日志。组件实例与 STEP 导入实体不能混计。记录为三姿态静态检查，尚未覆盖全行程或实测。
- 工程档案交互采用日志中的孔口坐标，单位 mm。J1 的固定孔与动孔初始坐标为 (4.60, −5)、(3.65, 5)，J2 为 (3.65, −5)、(3.25, 4)。按顺时针转动，分别用 −15° 和 0° 起始跨距减去当前跨距。两项先相加再取三位小数。余量按 12 mm 减去合计计算，仅用于三指同步、差动居中的近似。已对照 J1 和 J2 绳路 CSV 全部 562 行。关节间隙另用 Ø0.6 mm 直绳假设，实购 Ø0.55 mm。下单与装配、标定、抓取验证应分开更新。
- 下次更新时先核对直脚扭簧、销轴与首件记录。采购文件、订单、原始模型和计算包均保留在站外。项目页只引用 R6。12 月 13 日评审属于 Juniper D，`arm.bin` 仅在工程档案的「前版评审」展开时载入，数据不可作为 R6 结果。三种早期造型已退出项目页。

## 复现 R6 装配演示

- 项目 `#motion` 从完全分解开始，手动播放、反向分解、拖动进度或选四个节点。拖动旋转，Shift 加滚轮缩放，双击还原当前视角。路径只说明结构关系，未校核装配顺序和运动间隙。动画不演示抓取。若不支持 WebGL 或网格不可用则显示 `r6-exploded.webp`。
- 使用安装了 CadQuery 和 NumPy 的 Python 运行 `python scripts/export-arm-r6.py "R6-总装-试配.STEP"`。导出器核对原始摘要，生成 `r6-bodies.bin`。文件按实体保存坐标和三角面索引，毫米坐标放大 256 倍量化后压缩，仅供展示。请勿加入原始 STEP。换版前先核对实体顺序、颜色、轴线、分组与图像，再更新摘要。
- `r6-motion.js` 的 `offsets(t)` 使用从 0 到 1 的进度。42 号实体是参考件。四段末尾累计 25、42、69、98 个实体回到 STEP 保存位置。百分比表示动画时间。`r6-viewer.js` 负责三维视图、材质、终端暂停与低画质策略。
- 项目 `#process` 中的 `r6-layout.webp` 为 3968 × 2336 同比例正交铺开渲染。按从左上到右下排序，框架 17 个（0–15、65），手指 27 个（16–39、95–97），差动 25 个（40–64），驱动 29 个（66–94）。总计 98 个 STEP 实体，含单个舵机模型中的多个实体，未包含未建模的软绳。与 SolidWorks 的 106 个实例和 19 件打印件分别统计。
- 四区放大由 `reader.js` 驱动。更新时检查四区边界、按钮遮挡、原图链接与中英文图注。`#validation` 指向工程档案 `#assembly` 的本版试装清单。

## 页面与数据

| 内容 | 修改位置 |
| --- | --- |
| 终端项目摘要、主题、工程档案入口 | `content/projects.json` 中的 `arm` |
| 终端档案及导出文本 | `content/archives.json` 的 `X-011`，构建时更新 `public/archives/RHINE-LAB-X-011.txt` |
| 中英文项目介绍、评审解释、验证计划 | `scripts/build-arm-pages.mjs` |
| 前版 12 项评审问题 | `content/arm-issues.mjs`，按原表编号排列。阶段表示下一次检查节点 |
| 审核过的几何轮廓和绳长数据 | `content/arm-review.json`，由 `scripts/export-arm-evidence.py` 生成 |
| 页内导航、R6 绳路计算、前版曲线和剖面交互 | `public/cases/arm/reader.js` |
| 前版数字样机、三视角和演示姿态 | `public/cases/arm/arm.js` 和 `arm.bin` |
| 两页样式 | `public/cases/arm/arm.css` |

`index.html` 和 `engineering.html` 都由生成器输出。改完文案或表格后运行下列命令，并将输出的两页一同保存到源码库。常规构建使用已生成的页面，无需 CAD 软件。

```powershell
node scripts/build-arm-pages.mjs
node scripts/build-arm-pages.mjs --check
npm run build
npm run preview
```

## 前版证据与限制（2026 年 12 月 13 日）

- 评审依据为 `ARM_Engineering_Review.pdf` 和 `ARM_Review_Evidence.zip`。报告中的约束、静态检查、运动抽样及扭矩估算各有适用范围。静态结果只适用于 `ARM_Juniper_Truss.step` 的保存姿态。7,021 是筛查的配对总数，包围盒初筛后仅对必要的配对求交。
- 图表的 83 个点来自 `data/travel.csv`。横轴依次为演示姿态，纵轴为腕侧增量减去指内缩短。A、B、C 对应 Finger1、Finger3、Finger2。逆算值来自 `data/inverse.csv` 的首组假设。两种收绳量都不能直接设为控制参数。
- 越界图使用 `ARM_Test_16deg.step` 的掌盘和二级杠杆。沿 X = −20.5 mm 取剖面，截面绕 (Y, Z) = (0, 19) 旋转。红色区域表示截面重合，20.40 mm³ 使用三维实体求交体积。另一个绕线轴与掌盘的碰撞不属于这对零件。图示的 +16° 是指定的极限检查姿态。
- 原有 `arm.bin` 与 Juniper 方案交付文件相同。`face.webp` 使用该版整机渲染，`form-*.webp` 来自 `ARM_Form_Renders.zip` 三个外观方案的 main 和 front 图。几何、配合和材料尚未定型。网站不托管原始设计文件、工作报告或试件 STEP。
- 复现数据时，使用已安装 CadQuery 的 Python 环境执行 `python scripts/export-arm-evidence.py <资料目录>`。同一目录下需有上面列出的 PDF、证据包及两个 STEP。脚本校验整机摘要、证据包与本地文件的一致性，重新导入并检查实体有效性，导出剖面和原表采样。脚本没有重新运行全面碰撞筛查。
- 新版模型先独立复核。更新源文件摘要、零件名、剖面坐标、姿态及断言，同时核对正文、图表量程、关键读数和档案摘要。保留旧版结果的日期与适用范围。台架、实物样机、负载与温升数据需附对应试验条件和记录。

## 浏览器检查

将 `REVIEW_ORIGIN` 设为预览服务器地址。`node scripts/check-arm-archive.mjs` 使用仓库现有的 Playwright 环境，可另设 `REVIEW_CHANNEL=chrome` 或 `msedge`。覆盖两种语言、四种视口、真实页面导航、装配与分解、四区查看、零件页刷新定位、前版演示按需加载、问题筛选和模型失败回退。`node scripts/check-project-toolbar.mjs` 复查从终端进入与刷新后的公共工具栏。
