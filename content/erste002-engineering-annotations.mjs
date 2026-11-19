/** Coordinates refer to the audited image crop, not world units. */
export const markedPlates = {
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
      { id:'milestone-support', label:['加杆','ADD THE BRIDGE'], text:['跨接前部两侧，尝试限制相对变形。','The rod links the front sides to limit relative movement.'] },
      { id:'eng-support-checks', label:['实物装配','PHYSICAL ASSEMBLY'], text:['杆件与 PCB 干涉。一次拆杆后装配成功，但整机仍偏软。','The rod fouled the PCB. One build went together after the rod was removed, but still flexed.'] },
    ],
    boundary:['STL 未包含 PCB，图中仅定位杆件。','The STL does not contain the PCB; the overlay locates the rod only.'],
  },
};
