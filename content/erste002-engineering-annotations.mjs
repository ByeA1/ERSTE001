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
    className:'rib-study', headline:['后部筋板相连，前部被开口分隔。','Rear ribs connect. Front openings interrupt.'],
    method:['V2 上盖 STL · 同一正交镜头等比例截取','V2 upper-shell STL · equal-scale crops of one orthographic view'],
    slots:['v2-mounting','v2-ribs'],
    notes:[
      { id:'milestone-mjf', label:['首轮 MJF','FIRST MJF'], text:['按键盖与上盖分件，给按键留出运动空间；上盖加入筋板和安装孔。','Separating the button cover from the shell allowed it to move. Ribs and mounting holes were added to the shell.'] },
      { id:'eng-early-fit', label:['实物观察','OBSERVED'], text:['后部相对较强；整机仍偏软，安装孔位不准。','The rear felt stiffer. The assembly still flexed and mounting holes misaligned.'] },
      { label:['结构分析','ANALYSIS'], text:['后部筋板可借连续壳面分散载荷。前部开口让传力绕行，局部安装柱不能替代跨接。','Rear ribs can spread loads through the continuous shell. Front openings divert the load path; local mounts cannot bridge the gap.'] },
    ],
  },
  'eng-support': {
    className:'span-study', headline:['跨接杆连起壳体，也占用了 PCB 空间。','The bridge linked the shell but fouled the PCB.'],
    method:['V2 / V3 上盖 STL · 同机位、同尺度、同裁切','V2 / V3 upper-shell STL · matched camera, scale and crop'],
    slots:['v2-span','v3-span'],
    notes:[
      { id:'milestone-support', label:['设计意图','DESIGN INTENT'], text:['连接前部两侧，减少相对变形。','Link the two sides at the front to limit relative movement.'] },
      { label:['装配观察 · V3 图中 01','ASSEMBLY RECORD · V3 / 01'], text:['再次 MJF 装配时，杆件与 PCB 干涉。','The rod interfered with the PCB during the next MJF assembly.'] },
      { id:'eng-support-checks', label:['拆杆取舍','REMOVAL TRADE-OFF'], text:['拆杆后装成一次，但整机仍偏软。','One build went together after removing the rod, but still flexed.'] },
    ],
    boundary:['图示只定位跨接杆与接点。PCB 干涉来自装配记录，图中不标定接触位置。','The render locates the bridge and its joints. The clash is documented in the assembly record; no contact point is mapped here.'],
    secondary:['同轮还发现按键盖与上盖、微动配合不良，缺少抬起限位；侧键小板干涉，电池固定不稳。','The same build also revealed button cover fit issues at the shell and switch, a missing lift stop, side-button board interference and poor battery retention.'],
  },
};
