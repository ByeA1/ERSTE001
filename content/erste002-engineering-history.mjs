export const stages = [
  { id: 'eng-form', version: 'V1', title: ['开放式筋板壳', 'Open ribbed shell'],
    upper: ['单件上盖，前部开口外露。', 'Single shell with the front opening exposed.'],
    inside: ['弧形筋贴合壳面，开口将前部安装区与后段筋板分开。', 'Curved ribs follow the shell. The opening separates the front mounting area from the rear ribs.'] },
  { id: 'eng-evolution', version: 'V2', title: ['独立按键盖', 'Separate button cover'],
    upper: ['上盖与按键盖分件。', 'The shell and button cover are separate.'],
    inside: ['后部弧筋保留，安装柱与相邻筋位有所调整。', 'Rear curved ribs remain, with revised mounting posts and adjacent ribs.'] },
  { id: 'eng-support', version: 'V3', title: ['前部跨接支撑', 'Front spanning support'],
    upper: ['滚轮槽和前部功能片体外露。', 'Wheel slot and front functional panel are visible.'],
    inside: ['新增长跨接杆穿过前部开口，后段另有横跨构件。', 'A long rod crosses the front opening. A separate member spans the rear.'] },
  { id: 'eng-built', version: 'V4', title: ['跨接布局调整', 'Revised span layout'],
    upper: ['外形延续 V3 的分件和滚轮槽。', 'The outer form retains the V3 part split and wheel slot.'],
    inside: ['V3 的一根前部长杆从此版网格中消失，后部跨接仍可见。', 'One long front rod from V3 is absent from this mesh. The rear span remains visible.'] },
  { id: 'eng-decisions', version: 'V5', title: ['重排前杆与后段筋网', 'Reworked rod and rear web'],
    upper: ['外部轮廓维持，主要改变集中在内侧。', 'The outer profile is retained, with most changes on the inside.'],
    inside: ['前部出现转折跨杆，底缘有折边，后段呈网格状。', 'An angled front span, flanged lower edge and lattice-like rear web are visible.'] },
];

export const historicalChapters = [
  {
    id: 'eng-built',
    headline: ['整机装配后的受力与机构检查。', 'Load and mechanism checks after assembly.'],
    lead: ['红滚轮样机完成实体总装，并检查了支撑杆、按键动作和电池固定。', 'The red-wheel prototype was fully assembled, with checks of its rod support, button travel and battery retention.'],
    studies: [
      {
        id: 'milestone-built', kicker: 'V4 / PHYSICAL ASSEMBLY', heading: ['红滚轮样机的总装与裸壳', 'The red-wheel assembly and bare shell'],
        notes: [
          [['装配结果', 'Build result'], ['以红滚轮识别这件装配样机。同阶段裸壳可看到筋板、支撑杆及安装柱。', 'The red wheel identifies this assembly. The bare shell from the same stage exposes its ribs, support rod and mounting posts.']],
          [['支撑观察', 'Support observation'], ['新增支撑杆仍偏弱。杆件截面、支点和连接区域是后续设计排查方向。', 'The added rod was still weak. Its section, support points and joints were areas to revisit.']],
        ],
        figures: ['evo-built', 'stiffness-photo'],
      },
      {
        id: 'eng-built-button', kicker: 'V4 / BUTTON FLEX', heading: ['按键盖的倾斜与局部翘起', 'Button cover tilt and local lift'],
        notes: [
          [['实物观察', 'Observed'], ['按键盖下压时倾斜并局部翘起，运动偏离预期轨迹。', 'The button cover tilted and lifted locally under a press, departing from the intended trajectory.']],
          [['设计者分析', 'Designer analysis'], ['片体偏软，后连接板减重过多。预期弯折段相对偏厚，变形因此可能向前转移至盖体。', 'The designer linked the forward flex to a thin panel, excessive rear plate cutback and a relatively thick intended bend zone.']],
        ],
        related: [['IMG-V4-KEY', ['查看 V4 按键盖内侧', 'View the V4 button cover underside']]],
      },
      {
        id: 'eng-built-fit', kicker: 'V4 / SUPPORT AND RETENTION', heading: ['杆件支撑与电池固定需要重新设计', 'Rod support and battery retention needed revisions'],
        notes: [
          [['支撑', 'Support'], ['检查杆端与上盖的连接范围，以及受力点如何把载荷传给壳体。', 'Check the rod’s footprint on the shell and how the load reaches it.']],
          [['装入路径', 'Insertion'], ['电池难装入。原有进入方向与受阻位置需要分别核对。', 'The battery was hard to insert. The entry path and blocking features need separate checks.']],
          [['到位保持', 'Retention'], ['电池到位后仍松动。最终修订改变装入方向，保持状态仍需实物检查。', 'The battery was loose once seated. The final revision changed the insertion direction; retention still needs a physical check.']],
        ],
      },
    ],
  },
];

export const threads = [
  {
    title: ['刚度', 'Stiffness'],
    links: [
      ['V2', 'eng-early-fit', ['初始筋板 · 整机偏软', 'Initial ribs · assembly flex']],
      ['V3', 'milestone-support', ['加杆 · 干涉与拆杆', 'Add rods · clash and removal']],
      ['V4', 'milestone-built', ['整机装配 · 杆件仍弱', 'Full build · rod still weak']],
      ['V5', 'eng-case-stiffness', ['折边与接点', 'Flanges and joints']],
    ],
  },
  {
    title: ['按键', 'Buttons'],
    links: [
      ['V2', 'milestone-mjf', ['独立按键盖', 'Separate button covers']],
      ['V3', 'eng-support-checks', ['微动配合 · 缺限位', 'Switch fit · missing stop']],
      ['V4', 'eng-built-button', ['翘起 · 厚度和连接', 'Lift · thickness and mount']],
      ['V5', 'eng-case-button', ['恢复固定 · 重设刚柔', 'Restore mount · tune flex']],
    ],
  },
  {
    title: ['装配', 'Assembly'],
    links: [
      ['V2', 'eng-early-fit', ['孔位误差', 'Hole misalignment']],
      ['V3', 'eng-support-checks', ['侧键小板 · PCB 空间', 'Side board · PCB space']],
      ['V4', 'eng-built-fit', ['电池难装且松动', 'Difficult insertion · loose fit']],
      ['V5', 'eng-case-battery', ['自下向上装入', 'Insert upward from below']],
    ],
  },
];
