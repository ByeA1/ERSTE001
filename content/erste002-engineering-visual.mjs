// The latest design record and the physical evidence have separate identities.
export const chapters = [
  ['eng-overview', '00', ['概览', 'Overview'], 'ENGINEERING OVERVIEW'],
  ['eng-comparison', 'V1–V5', ['五版对比', 'Revision comparison'], 'STL COMPARISON'],
  ['eng-evolution', 'V2', ['初期验证', 'Early evidence'], 'EARLY EVIDENCE'],
  ['eng-support', 'V3', ['支撑取舍', 'Support trade-offs'], 'STRUCTURAL COMPROMISES'],
  ['eng-built', 'V4', ['整机迭代', 'Assembly development'], 'ITERATIVE DEVELOPMENT'],
  ['eng-decisions', 'V5', ['最终修订', 'Final revision'], 'FINAL REVISION'],
  ['eng-current', '06', ['路线复盘', 'Engineering review'], 'ENGINEERING CONCLUSION'],
  ['eng-v5-current', '07', ['当前 V5', 'Current V5'], 'ASSEMBLED PROTOTYPE'],
];

export const media = {
  cover: { source: 'P4238', title: ['红滚轮实体装配版', 'Red-wheel physical build'], version: ['V4 · 红滚轮实体装配', 'V4 · Red-wheel physical assembly'], sizes: '(max-width: 800px) 94vw, 65vw' },
  'form-fdm': { source: 'P4241', title: ['未分件的连续曲面与层纹', 'Continuous shell surface and FDM layers'], version: ['FDM 手感样件', 'FDM form sample'] },
  'form-generations': { source: 'P4237', title: ['① FDM 外形样件 · ② V2 · ③ V4 红滚轮样机', '① FDM form sample · ② V2 · ③ V4 red-wheel assembly'], version: ['三个实物的分件与轮廓对照', 'Part boundaries and profiles across three objects'], marks: [['1', 75, 19], ['2', 53, 40], ['3', 25, 67]] },
  'form-profile': { source: 'P4242', title: ['低前缘与掌心隆起', 'Low nose and raised palm profile'], version: ['FDM 样件 · 侧视', 'FDM sample · side view'], sizes: '(max-width: 465px) 91vw, (max-width: 1360px) 44vw, 590px' },
  'evo-built': { source: 'P4240', title: ['红滚轮样机居中', 'Red-wheel build at centre'], version: ['V4 · 红滚轮实体装配', 'V4 · Red-wheel physical assembly'], sizes: '(max-width: 800px) 45vw, 18vw' },
  'stiffness-photo': { source: 'P4236', title: ['① 筋板 · ② 跨接杆 · ③ 安装柱', '① Ribs · ② Spanning rod · ③ Mounting posts'], version: ['V4 · 裸壳内侧', 'V4 · Shell interior'], marks: [['1', 69, 46], ['2', 73, 22], ['3', 35, 72]] },
  'front-openings': { source: 'P4235', title: ['裸壳前部的功能开口与安装区域', 'Functional openings and mounting area at the front'], version: ['V4 · 同阶段裸壳', 'V4 · Matching bare shell'] },
  'v5-build-photo': { source: 'P4702', title: ['V5 整机实拍。可见右手非对称上盖、独立主键和红色滚轮。', 'Assembled V5 prototype showing the asymmetric shell, separate main buttons and red scroll wheel.'], version: ['V5 · 整机实拍', 'V5 · Assembled prototype'] },
  'v5-underside-photo': { source: 'P4701', title: ['V5 开放式底部实拍。可见斜向加强筋、后部网格和安装位置。', 'V5 open underside showing diagonal ribs, the rear lattice and mounting locations.'], version: ['V5 · 底面实拍', 'V5 · Underside photograph'] },
};
