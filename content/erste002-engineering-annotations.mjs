/** Coordinates refer to the audited image crop, not world units. */
export const markedPlates = {
  'v4-mounting': {
    frame:[1000,1000], title:['V4 · 修订前','V4 · BEFORE REVISION'],
    marks:[
      { n:'01', at:[343,831], paths:['M 343 831 L 421 831 L 540 746'], targets:[[540,746]],
        label:['前部尚无 V5 的转折跨杆','The V5 angled bridge is not present here'] },
    ],
  },
  'v5-mounting': {
    frame:[1000,1000], title:['V5 · 修订后','V5 · AFTER REVISION'],
    marks:[
      { n:'01', at:[410,879], paths:['M 410 879 L 507 879 L 540 746'], targets:[[540,746]],
        label:['前杆改为转折跨接','Angled front bridge'] },
      { n:'02', at:[137,870], paths:['M 137 870 L 204 870 L 291 855'], targets:[[291,855]],
        label:['开放底缘的折边','Flange along the open lower edge'] },
      { n:'03', at:[817,386], paths:['M 817 386 L 817 465 L 775 574'], targets:[[775,574]],
        label:['前杆接入上盖的区域','Front bridge connection to the upper shell'] },
    ],
  },
  'v2-mounting': {
    view:'v2-front', frame:[1000,1000], title:['前部 · 开口与安装区','FRONT · OPENING AND MOUNTS'],
    marks:[
      { n:'01', at:[895,444], paths:['M 895 444 L 864 522'], targets:[[864,522]],
        label:['前部开口打断壳面','Front opening interrupts the shell'] },
      { n:'02', at:[227,560], paths:['M 227 560 L 385 560 L 468 642','M 385 560 L 468 375'], targets:[[468,642],[468,375]],
        label:['功能安装柱分立在片体上','Separate mounting posts on the panel'] },
    ],
  },
  'v2-ribs': {
    view:'v2-rear', frame:[1000,1000], title:['后部 · 弧筋与连接','REAR · CURVED RIBS AND JOINTS'],
    marks:[
      { n:'03', at:[805,756], paths:['M 805 756 L 686 756 L 566 788'], targets:[[566,788]],
        label:['弧筋沿连续壳面延伸','Curved rib follows the continuous shell'] },
      { n:'04', at:[490,369], paths:['M 490 369 L 438 460 L 266 607'], targets:[[266,607]],
        label:['弧筋与纵向筋交汇','Curved and longitudinal ribs meet'] },
    ],
  },
  'v2-span': {
    view:'v2-span', frame:[1000,530], title:['V2 · 加杆前','V2 · BEFORE THE BRIDGE'],
    marks:[
      { n:'01', at:[284,198], paths:['M 284 198 L 344 198 L 399 225'], targets:[[399,225]],
        label:['对应位置尚无跨接杆','No bridge at the corresponding location'] },
    ],
  },
  'v3-span': {
    view:'v3-span', frame:[1000,530], title:['V3 · 加杆后','V3 · WITH THE BRIDGE'],
    marks:[
      { n:'01', at:[309,237], paths:['M 309 237 H 400'], targets:[[400,237]],
        label:['新增前部跨接杆','Added front bridge'] },
      { n:'02', at:[471,382], secondAt:[478,66], paths:['M 471 382 L 438 420 H 400','M 478 66 L 443 92 H 400'], targets:[[400,420],[400,92]],
        label:['杆件两端接入壳体','Rod joins the shell at both ends'] },
    ],
  },
};

export const annotatedChapters = {
  'eng-evolution': {
    className:'rib-study', headline:['后部筋板相连，前部被开口分隔','Rear ribs connect. Front openings break up the shell.'],
    method:['V2 上盖 STL · 同一正交镜头等比例截取','V2 upper-shell STL · equal-scale crops of one orthographic view'],
    slots:['v2-mounting','v2-ribs'],
    notes:[
      { id:'eng-early-fit', label:['首轮 MJF · 实物观察','FIRST MJF BUILD'], text:['后部相对较硬，整机仍偏软。','The rear felt stiffer, but the assembly still flexed.'] },
      { label:['结构分析','STRUCTURAL ANALYSIS'], text:['后部载荷可经连续壳面分散；前部开口迫使传力绕行。','The rear shell can distribute loads across a continuous surface. Front openings force the load path around them.'] },
    ],
  },
  'eng-support': {
    className:'span-study', headline:['跨接杆与 PCB 争用装配空间','The bridge and PCB competed for space'],
    method:['V2 / V3 上盖 STL · 同机位、同尺度、同裁切','V2 / V3 upper-shell STL · matched camera, scale and crop'],
    slots:['v2-span','v3-span'],
    notes:[
      { id:'eng-support-checks', label:['装配记录','ASSEMBLY RECORD'], text:['为限制前部相对变形而加的跨接杆挡住了 PCB。设计者剪掉跨接杆后完成装配，整机仍偏软。','The bridge added to limit front flex fouled the PCB. The designer cut it away and completed assembly, but the mouse still flexed.'] },
    ],
    boundary:['STL 未包含 PCB，图中仅定位杆件。','The STL does not contain the PCB; the overlay locates the rod only.'],
  },
};

// Source pixels on the five existing 768 × 512 renders, with one common crop.
// The red oval locates a feature without altering the source geometry or scale.
export const overviewCrop = [69, 39, 619, 427];
export const overviewMarks = [
  { focus:[518,316,39,27], caption:['后部弧筋沿壳面布置','Curved ribs follow the rear shell'] },
  { focus:[231,166,30,21], caption:['调整前部安装柱及相邻筋位','Front mount and adjacent ribs revised'] },
  { focus:[317,251,57,26,-24], caption:['新增前部跨杆','Front bridge added'] },
  { focus:[522,366,59,27,10], caption:['保留后段跨接','Rear brace retained'] },
  { focus:[510,341,54,38], caption:['调整前杆与后段筋网','Front bridge and rear web revised'] },
];
