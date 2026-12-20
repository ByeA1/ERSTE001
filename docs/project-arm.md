# Project A.R.M. 项目页维护

当前为 R6 首版试制。项目于 2026 年 11 月 12 日立项，2026 年 12 月 16 日首批零件已下单，尚未装配。100 g 为提起目标。Project A.R.M. 沿用原项目名。网站开场取自 `content/projects.json` 的 `featuredProject`，终端展示编号为 003。原始档案导出仍使用 X-011。

## R6 资料与更新边界

- 旧整机图 `r6-assembly.webp`、机构图 `r6-face.webp`、`r6-truss.webp`、`r6-inside.webp`、`r6-motor.webp` 与打印件分解图 `r6-kit.webp` 由首版压缩包中的 `R6-总装-试配.STEP` 转网格后渲染。原文件 SHA-256 为 `16be037069f73ed175c15a3aaf7bd30c72bd179e1c61efac7de0ca45458e085a`。分解图仅展示 19 件打印件。网页固定石墨橙，按打印清单区分哑黑、浅灰与安全橙，无配色切换。
- 106 个组件实例及 0、12、13 mm 三姿态检查取自 R6 开发日志。组件实例与 STEP 导入实体不能混计。记录为三姿态静态检查，尚未覆盖全行程或实测。
- 单指绳路交互采用日志中的孔口坐标，单位 mm。J1 的固定孔与动孔初始坐标为 (4.60, −5)、(3.65, 5)，J2 为 (3.65, −5)、(3.25, 4)。按顺时针转动，分别用 −15° 和 0° 起始跨距减去当前跨距。两项先相加再取三位小数。余量按 12 mm 减去合计计算，仅用于三指同步、差动居中的近似。已对照 J1 和 J2 绳路 CSV 全部 562 行。关节间隙另用 Ø0.6 mm 直绳假设，实购 Ø0.55 mm。下单与装配、标定、抓取验证应分开更新。
- 下次更新时先核对直脚扭簧、销轴与首件记录。采购文件、订单、原始模型和计算包均保留在站外。项目页只引用 R6。12 月 13 日评审属于 Juniper D，旧模型 `arm.bin` 不在新版页面载入，数据不可作为 R6 结果。三种早期造型已退出项目页。

## V1 / R6 单页（2026.12.20）

首页封面为 `plates/studio.webp`。唯一案例入口为 `/cases/arm/index.html`。旧 `engineering.html` 使用 replace 保留查询参数，将原有锚点转到机构、绳路计算、设计演进和验证段落。旧产品锚点 `#motion` 打开爆炸视图，`#process` 定位到独立的零件平铺图。设计初衷并入双镜头抓取演示 `#grasp`，旧 `#intent` 定位到同一段。滚动只移动页面。可见的抓取与分解演示按独立时钟循环，手动拖动进度或点选装配后暂停，可从当前位置继续。

### 修改与复现

- 在 `scripts/build-arm-pages.mjs` 维护双语内容与旧链接映射。执行 `node scripts/build-arm-pages.mjs` 生成 HTML，再用 `node scripts/build-arm-pages.mjs --check` 核对。注册表保留一个 page，无 archivePage。工具栏由宿主或 Vite 在独立打开时装配。
- `edition.css` 控制排版，`edition.js` 管理交互和后台暂停。首屏用固定正交投影，绕 (0, −3, 0) mm 旋转，短边视野为 212 mm。不要按逐帧包围盒缩放。若重绘 studio.webp，请同步核对 edition.css 中的海报比例、偏移和页面生成器中的初始引线。首屏先绘制海报，可见时按 motion.free 从原始 CAD 姿态开始空载开合和悬浮。手动旋转结束后按松手速度衰减滑行，至少 1.55 秒后开始复位，复位用时 0.82 秒。按住可中止滑行。手动暂停优先。减少动态效果时默认静止。Three.js r183 由站内 vendor 提供，`r6-scene.js` 共享一个 WebGL2 渲染器，按需将结果绘入当前可见的画布。滚轮与纵向滑动由浏览器处理。WebGL2 不可用时改用整机、分解、平铺和机构静帧以及三阶段触点示意。
- 在仓库根目录用 Blender 5.3 执行 `blender -b --factory-startup -P scripts/arm-studio.py -- D:/RhineTerminal/public/cases/arm/plates`。仅重绘某一张时在输出路径后添加文件主名。脚本读取 r6-bodies.bin、parts.json 和 assembly-steps.json。材质和倒角着色仅用于渲染。禁止以画面估算真实表面、制造尺寸或配合。
- 维护版本时先核对 STEP 与网格摘要。Python 3、NumPy、SciPy 可运行 `python scripts/arm-rig.py` 重新生成三份数据。单位为毫米，坐标为 (X, −Y−20, −Z)。网格的 98 个实体仅用于绘图与点选，区别于 106 个组件实例和 19 个打印件。
- 装配时保持单位变换。滑杆以 0 到 1 映射到 R6 的 assembled 与 exploded 端点。每帧从原始网格重新施加分级轴向位移，驱动总成保持组装状态，挡圈先于销轴移开。刚性网格未模拟挡圈的弹性张开，脱槽时可能短暂相交。分解仅说明结构关系，未验证装配工序。独立平铺图使用 flat 位置和四元数，一级杠杆以叉口朝侧面展开。渲染底图和点选投影须同步更新。
- 演示用异形工件取自 motion.target.outline 的 XZ 九边形，端部收窄，三根手指分别对准三个支承面。画面和接触计算共用轮廓。左侧只显示掌盘和手指，右侧只显示差动部件及绳路，两路相机共用同一进度。色条表示同一比例下的三路竖直行程。motion.json 基于假设的关节耦合和指垫间隙，接触后假设远节继续弯曲。三路位移由孔口间直绳缩短估算，杠杆角由分绳竖直投影得到。导向、锚点、卷绕、弹性、摩擦、接触及全程干涉没有经过联合验证。不得用作实机控制指令。
- 演进记录以 R1 框架、R2 试配、R3 导向、R4 限位、R5 对中原记录及 R6 装配说明为依据。当前没有可核对的整机测试结果。下一次更新 `#validation` 时请同时记录实购件差异、试装条件、原始照片与测量结果。

## 前版证据与限制（2026 年 12 月 13 日）

- 评审依据为 `ARM_Engineering_Review.pdf` 和 `ARM_Review_Evidence.zip`。报告中的约束、静态检查、运动抽样及扭矩估算各有适用范围。静态结果只适用于 `ARM_Juniper_Truss.step` 的保存姿态。7,021 是筛查的配对总数，包围盒初筛后仅对必要的配对求交。
- 图表的 83 个点来自 `data/travel.csv`。横轴依次为演示姿态，纵轴为腕侧增量减去指内缩短。A、B、C 对应 Finger1、Finger3、Finger2。逆算值来自 `data/inverse.csv` 的首组假设。两种收绳量都不能直接设为控制参数。
- 越界图使用 `ARM_Test_16deg.step` 的掌盘和二级杠杆。沿 X = −20.5 mm 取剖面，截面绕 (Y, Z) = (0, 19) 旋转。红色区域表示截面重合，20.40 mm³ 使用三维实体求交体积。另一个绕线轴与掌盘的碰撞不属于这对零件。图示的 +16° 是指定的极限检查姿态。
- 原有 `arm.bin` 与 Juniper 方案交付文件相同。`face.webp` 使用该版整机渲染，`form-*.webp` 来自 `ARM_Form_Renders.zip` 三个外观方案的 main 和 front 图。几何、配合和材料尚未定型。网站不托管原始设计文件、工作报告或试件 STEP。
- 复现数据时，使用已安装 CadQuery 的 Python 环境执行 `python scripts/export-arm-evidence.py <资料目录>`。同一目录下需有上面列出的 PDF、证据包及两个 STEP。脚本校验整机摘要、证据包与本地文件的一致性，重新导入并检查实体有效性，导出剖面和原表采样。脚本没有重新运行全面碰撞筛查。
- 新版模型先独立复核。更新源文件摘要、零件名、剖面坐标、姿态及断言，同时核对正文、图表量程、关键读数和档案摘要。保留旧版结果的日期与适用范围。台架、实物样机、负载与温升数据需附对应试验条件和记录。

## 验证

执行 `node --test scripts/check-arm-orbit.mjs` 检查惯性、急停、反向、跨帧率和复位。`orbit-motion.js` 使用角速度与时间求绝对姿态。渲染器在支持 WEBGL_multi_draw 时按材质合批，选中零件或不支持扩展时保留独立网格。执行 `node scripts/check-arm-poses.mjs` 核对两套网格、三组端点、往返一致性和触点投影。执行 `npm run build` 后运行 `npm run preview`。另开终端运行 `node scripts/check-arm-archive.mjs`。使用本地 Playwright 与 Chrome，可设置 REVIEW_ORIGIN、REVIEW_CHANNEL、REVIEW_OUT 及 REVIEW_DIRECT_ONLY。
