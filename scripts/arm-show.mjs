export function show(t) {
  const scenes=[
    ['00','PROJECT A.R.M.','三指自适应夹爪','Adaptive gripper','一台电机，三根手指。','One motor, three fingers.','open'],
    ['01','FIRST CONTACT','偏心抓取','Offset grip','圆柱偏向 A 指。它先碰到物体，另外两根手指还能继续合拢吗？','The cylinder sits closer to A. Can B and C keep closing after A makes contact?','contact'],
    ['01','SPLIT TRAVEL','两级差动','Two-stage differential','主绳提起拉叉。一级杠杆连接 C 指与二级杠杆，二级杠杆的两端分别牵引 A、B 指。','The main line lifts the fork. Lever 1 drives C and lever 2, whose ends pull A and B.','wrist'],
    ['02','PARTS INDEX','零件铺散','Parts layout','98 个 R6 网格实体按相同比例铺开。未建模的软绳不计入实体。','98 individual solids from R6 at one scale. Flexible tendons are not part of this mesh.','layout'],
    ['03','BUILD IT UP.','爆炸装配','Exploded assembly','从平面升起，沿安装轴线对齐。先合拢指节和腕部差动，再装回掌盘、支撑和驱动。','Lift the parts and align the axes. The joints and differential come together before the frame and drive.','explode'],
    ['04','A.R.M. V1','机械设计完成','Mechanical design complete','稳定提起 100 g 是设计目标。实物装配、驱动联调与抓取测试待完成。','A stable 100 g lift is the design goal. Assembly, commissioning and grip tests are pending.','finish']
  ];
  const cues=[
    [0,'A.R.M.','三指自适应夹爪','Adaptive gripper','一台电机，三根手指。','One motor, three fingers.'],
    [8,'FIRST <br>CONTACT','偏心抓取','Offset grip','圆柱偏向 A 指。哪根手指会先碰到它？','The cylinder is off centre. Which finger reaches it first?'],
    [18,'FIRST <br>CONTACT','A 指先碰到了。','A touches first.','A 指贴住圆柱。再收一点绳，另外两指会怎样？','A meets the cylinder. What happens as the drum keeps winding?'],
    [22,'ONE <br>INPUT','主绳收紧','Taking up slack','舵机转动卷线轮，主绳牵引拉叉沿两根光轴上移。','The servo turns the drum. The main tendon pulls the fork up both guides.'],
    [26,'SPLIT <br>TRAVEL','两级杠杆分配行程','Two levers split travel','一级杠杆牵引 C 指和二级杠杆。A 指受限，二级杠杆偏转，B 指继续合拢。','Lever 1 pulls C and lever 2. With A constrained, lever 2 tilts and B keeps closing.'],
    [31,'THREE <br>OUTPUTS','三指包络','Three points of contact','B、C 依次贴合。A 指的两个关节也在调整角度。','B and C meet the cylinder in turn. Both joints of A adjust to stay in contact.'],
    [35,'RELEASE','松开，回到张开位。','Return to open.','卷线轮放绳，六处关节靠扭簧回位。','The drum unwinds. Springs return all six joints.'],
    [40,'PARTS <br>INDEX','零件铺散图','Parts layout','同一比例，六个分区。三套指组共用一套驱动。','Six groups at one scale. All three fingers share one drive.'],
    [54,'DRIVE','主卷线轮','Drive drum','一根主绳从卷线轮引入腕部。','A single line runs from the drum into the wrist.'],
    [56,'LEVER 01','一级杠杆','Primary lever','一路给 C 指，另一路连接二级杠杆。','One output goes to C, the other to lever 2.'],
    [58,'LEVER 02','二级杠杆','Secondary lever','两端分别连接 A、B 支绳。记住这根橙色杠杆。','Its two ends pull A and B. Follow this orange lever.'],
    [60,'PARTS <br>INDEX','三套指组','Three fingers','每指两个转动关节，各有一根回位扭簧。','Each finger has two hinges, each with its own return spring.'],
    [62,'BUILD <br>IT UP.','从平面到安装轴线','From layout to axes','零件离开工作台，转向各自的装配姿态。','The parts lift off the bench and turn towards their mounting axes.'],
    [72,'BUILD <br>IT UP.','爆炸装配','Exploded assembly','沿虚线看孔与轴的对应关系。向下装配，向上拆解。','Follow the dashed axes. Scroll down to assemble, up to separate.'],
    [77,'BUILD <br>IT UP.','六个关节，三路输出。','Six joints, three outputs.','销轴穿入指节，扭簧就位。两级杠杆在腕部连接。','Pins enter the finger joints and the springs seat. Both levers meet at the wrist.'],
    [88,'BUILD <br>IT UP.','合拢腕架与驱动','Frame and drive','三指归位，掌盘与支撑合拢，最后接通主绳和三路支绳。','The fingers, palm and supports align. The drive and tendons complete the assembly.'],
    [96,'A.R.M.','机械设计完成','Mechanical design complete','稳定提起 100 g 是设计目标，实体抓取性能待验证。','A stable 100 g lift is the goal. Physical grip tests are pending.']
  ];
  return `<!doctype html>
<html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#101113"><title>Project A.R.M. V1 / 三指自适应夹爪</title>
<meta name="description" content="张凌峰的三指欠驱动夹爪。滚动查看 R6 偏心抓取原理、零件铺散和爆炸装配。">
<link rel="icon" href="/favicon.svg"><link rel="preload" href="anton.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="rolling.css"></head>
<body data-project-ready="loading">
<div id="scroller" tabindex="0">
<header><a href="/" data-project-local-navigation data-project-close>← ZLF</a><strong>PROJECT A.R.M. <i>/</i> V1</strong>
<div class="chapters">${[['运动模拟','Motion'],['零件铺散','Parts'],['爆炸装配','Assembly']].map((v,i)=>`<span><b>0${i+1}</b> ${t(...v)}</span>`).join('')}</div>
<a href="engineering.html" class="archive" data-case>${t('工程档案','Engineering archive')} ↗</a></header>
<main id="overview">
<div class="screen" data-chapter="0">
<div class="ink"></div><div class="number" aria-hidden="true">01</div>
<div id="model"><img src="fallback/open.webp" fetchpriority="high" alt="R6 三指自适应夹爪 / R6 adaptive gripper"></div>
<div class="tags" aria-hidden="true">
${['A','B','C','L2','L1','ST3215','W65','J1 + J2'].map(s=>`<b>${s}</b>`).join('')}
</div>
<div class="index-tags" aria-hidden="true">${[1,2,3,4,5,6].map(n=>`<b hidden>0${n}</b>`).join('')}</div>
<div class="copy">
<div class="eyebrow"><em>V1 / R6</em><span>ROBOTICS</span></div>
${cues.map(([p,title,zh,en,desc,english],i)=>`<section data-at="${p}"${i?' hidden':''}>
<${i?'h2':'h1'} class="${title==='A.R.M.'?'wordmark':''}">${title}</${i?'h2':'h1'}>
<h3>${t(zh,en)}</h3><p>${t(desc,english)}</p>
${!i?`<p>${t('第一根碰到物体后，另外两根怎么办？','One touches first. What about the other two?')}</p><div class="scroll"><b>↓</b> ${t('向下滚动，开始抓取','Scroll to close')}</div>`:''}
</section>`).join('')}
<svg class="inset" viewBox="-80 -75 160 150" aria-hidden="true"><circle r="65" class="guide"/><path d="M-74 0H74 M0 -74V74" class="guide"/><circle cx="9.8" cy="-3.5" r="21" fill="#ff5935"/>${['A','B','C'].map(x=>`<g><path/><circle r="4"/><text>${x}</text></g>`).join('')}</svg>
<div class="zones">${[['驱动','Drive'],['腕架','Frame'],['差动','Levers'],['指组','Fingers'],['回位','Springs'],['标准件','Hardware']].map((a,j)=>`<span>0${j+1} ${t(...a)}</span>`).join('')}</div>
</div>
<div class="stamp"><i></i> R6</div>
<div class="rail"><span class="specs">01 MOTOR　 /　 03 FINGERS　 /　 06 JOINTS</span>
<span class="mode"></span><span class="meter">00　/　000%</span></div>
<div class="wipe"></div>
</div></main>
<article>${scenes.map(([num,title,zh,en,text,trans,key],i)=>`<section><img src="fallback/${key}.webp" loading="${i?'lazy':'eager'}" alt="${zh} / ${en}"><div><b>${num} / ${title}</b><h2>${t(zh,en)}</h2><p>${t(text,trans)}</p>${i&&i<5?t('原理与装配示意','Illustrative motion and assembly'):''}</div></section>`).join('')}</article>
<footer><span>© 2026　ZHANG LINGFENG</span><a href="engineering.html" data-case>${t('查阅工程档案','Engineering archive')} ↗</a><a href="/" data-project-close>${t('返回终端','Terminal')} ↗</a></footer>
</div>
<script type="module" src="./rolling.js"></script></body></html>`;
}
