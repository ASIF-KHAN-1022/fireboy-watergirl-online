// ============================
// FIREBOY & WATERGIRL ONLINE
// game.js - Client-side logic
// ============================

const socket = io();

// --- State ---
let myRole = 'fire';
let roomCode = '';
let gameStarted = false;
let myLevel = 1;

// --- Canvas ---
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Responsive canvas
function resizeCanvas() {
  const maxW = Math.min(window.innerWidth - 40, 900);
  const scale = maxW / 900;
  canvas.style.width = maxW + 'px';
  canvas.style.height = (500 * scale) + 'px';
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

// ============================
// LEVEL DEFINITIONS (30 levels)
// ============================
// Helper: every level needs floors + walls + platforms + hazards + gems + doors + starts
// W=900, H=500, floor at y=460, left wall x=0 w=40, right wall x=860 w=40
function mkBase(extraPlatforms = []) {
  return [
    { x: 0,   y: 460, w: 900, h: 40,  color: '#2a2a3a' },
    { x: 0,   y: 0,   w: 40,  h: 460, color: '#2a2a3a' },
    { x: 860, y: 0,   w: 40,  h: 460, color: '#2a2a3a' },
    ...extraPlatforms,
  ];
}
function p(x,y,w,h=14){ return { x, y, w, h, color:'#3a3a4a' }; }
function lava(x,y,w,h=30){ return { x, y, w, h, type:'lava' }; }
function water(x,y,w,h=30){ return { x, y, w, h, type:'water' }; }
function poison(x,y,w,h=30){ return { x, y, w, h, type:'poison' }; }
function fg(x,y){ return { x, y, color:'fire', collected:false }; }
function wg(x,y){ return { x, y, color:'water', collected:false }; }
function doors(x,y,h=70){ return [
  { x, y, w:30, h, type:'fire' },
  { x:x+33, y, w:30, h, type:'water' },
];}

const LEVELS = [
  // ── Level 1 ── Tutorial: flat floor, gentle gaps
  {
    platforms: mkBase([p(100,370,120), p(280,320,100), p(460,360,120), p(660,300,120)]),
    hazards:  [lava(230,430,40), water(400,430,50), poison(600,430,50)],
    gems:     [fg(130,340), fg(310,290), wg(490,330), wg(690,270)],
    doors:    doors(820,390),
    fireStart:{x:60,y:400}, waterStart:{x:110,y:400},
  },
  // ── Level 2 ── Staircases
  {
    platforms: mkBase([p(50,400,80),p(160,360,80),p(270,320,80),p(380,280,80),p(490,240,80),p(600,280,80),p(710,320,80),p(820,260,40)]),
    hazards:  [lava(140,430,110),water(360,430,110),poison(580,430,110)],
    gems:     [fg(70,370),fg(290,290),fg(510,210),wg(620,250),wg(730,290),wg(830,230)],
    doors:    doors(820,180),
    fireStart:{x:55,y:420}, waterStart:{x:100,y:420},
  },
  // ── Level 3 ── Split paths
  {
    platforms: mkBase([
      p(40,300,120),p(200,220,100),p(100,150,80),
      p(480,300,120),p(640,220,100),p(760,150,80),
      p(350,400,60),
    ]),
    hazards:  [lava(170,430,170),water(370,430,90),poison(560,430,150),lava(730,430,120)],
    gems:     [fg(60,270),fg(220,190),fg(110,120),wg(500,270),wg(660,190),wg(770,120)],
    doors:    doors(820,70),
    fireStart:{x:55,y:400}, waterStart:{x:470,y:400},
  },
  // ── Level 4 ── Narrow jumps
  {
    platforms: mkBase([
      p(60,400,60),p(160,370,50),p(255,340,50),p(345,310,50),p(430,270,50),
      p(520,310,50),p(610,340,50),p(700,300,50),p(790,260,60),
    ]),
    hazards:  [lava(130,430,120),water(310,430,110),poison(490,430,120),lava(680,430,100)],
    gems:     [fg(70,370),fg(265,310),fg(440,240),wg(530,280),wg(710,270),wg(800,230)],
    doors:    doors(820,180),
    fireStart:{x:55,y:420}, waterStart:{x:100,y:420},
  },
  // ── Level 5 ── High ceiling climb
  {
    platforms: mkBase([
      p(40,420,80),p(160,370,80),p(80,310,80),p(200,250,80),p(100,190,80),p(220,130,80),
      p(480,420,80),p(600,370,80),p(520,310,80),p(640,250,80),p(540,190,80),p(660,130,80),
    ]),
    hazards:  [lava(130,430,20),water(560,430,20),poison(350,430,120)],
    gems:     [fg(55,390),fg(110,160),fg(230,100),wg(495,390),wg(550,160),wg(670,100)],
    doors:    doors(800,60),
    fireStart:{x:55,y:440}, waterStart:{x:470,y:440},
  },
  // ── Level 6 ── River crossing
  {
    platforms: mkBase([
      p(40,420,60),p(130,420,40),p(200,390,40),p(260,360,40),p(320,330,40),
      p(400,360,40),p(470,390,40),p(540,420,40),p(620,390,40),p(700,350,40),p(780,320,80),
    ]),
    hazards:  [lava(40,430,840,30)],
    gems:     [fg(145,390),fg(275,330),fg(410,330),wg(480,360),wg(630,360),wg(790,290)],
    doors:    doors(820,240),
    fireStart:{x:45,y:390}, waterStart:{x:90,y:390},
  },
  // ── Level 7 ── Alternating hazards
  {
    platforms: mkBase([
      p(40,380,60),p(140,340,60),p(240,300,60),p(340,260,60),
      p(460,260,60),p(560,300,60),p(660,340,60),p(760,300,80),
      p(280,400,60),p(500,400,60),
    ]),
    hazards:  [lava(110,430,120),water(280,430,60),lava(400,430,90),water(560,430,90),poison(700,430,80)],
    gems:     [fg(55,350),fg(255,270),fg(475,230),wg(350,230),wg(575,270),wg(775,270)],
    doors:    doors(820,220),
    fireStart:{x:55,y:410}, waterStart:{x:100,y:410},
  },
  // ── Level 8 ── Underground maze feel
  {
    platforms: mkBase([
      p(40,360,200),p(280,360,40),p(360,320,40),p(440,280,40),
      p(520,320,40),p(600,360,200),p(280,430,40,30),p(520,430,40,30),
      p(150,260,80),p(680,260,80),p(400,200,100),
    ]),
    hazards:  [lava(250,430,20),water(500,430,20),poison(320,370,30,30),poison(540,370,30,30)],
    gems:     [fg(160,230),fg(420,170),fg(55,330),wg(690,230),wg(620,330),wg(800,330)],
    doors:    doors(820,280),
    fireStart:{x:55,y:400}, waterStart:{x:100,y:400},
  },
  // ── Level 9 ── Zigzag
  {
    platforms: mkBase([
      p(40,420,100),p(200,370,80),p(80,310,80),p(240,250,80),p(120,190,80),
      p(400,190,80),p(560,250,80),p(440,310,80),p(600,370,80),p(760,310,80),p(680,250,80),p(800,200,60),
    ]),
    hazards:  [lava(150,430,40),water(290,430,40),poison(370,430,20),lava(500,430,40),water(650,430,100)],
    gems:     [fg(55,390),fg(90,280),fg(130,160),wg(415,160),wg(610,220),wg(800,170)],
    doors:    doors(820,120),
    fireStart:{x:55,y:440}, waterStart:{x:100,y:440},
  },
  // ── Level 10 ── Milestone: wide hazard sea
  {
    platforms: mkBase([
      p(40,420,60),p(150,380,50),p(240,340,50),p(330,300,50),p(420,260,50),p(510,220,50),
      p(600,260,50),p(690,300,50),p(780,260,80),
      p(200,420,30),p(470,420,30),p(680,420,30),
    ]),
    hazards:  [lava(110,430,80),water(240,430,80),lava(380,430,80),water(520,430,80),poison(660,430,80)],
    gems:     [fg(55,390),fg(250,310),fg(520,190),fg(430,230),wg(610,230),wg(700,270),wg(790,230)],
    doors:    doors(820,180),
    fireStart:{x:55,y:440}, waterStart:{x:100,y:440},
  },
  // ── Level 11 ── Wall jumps (tall skinny platforms)
  {
    platforms: mkBase([
      p(60,420,40),p(150,360,40),p(240,300,40),p(330,240,40),p(420,180,40),
      p(510,240,40),p(600,300,40),p(690,240,40),p(780,180,60),
      p(120,420,20),p(300,420,20),p(560,420,20),
    ]),
    hazards:  [lava(110,430,30),water(280,430,30),poison(440,430,60),lava(620,430,50),water(730,430,70)],
    gems:     [fg(65,390),fg(335,210),fg(425,150),wg(515,210),wg(695,210),wg(790,150)],
    doors:    doors(820,100),
    fireStart:{x:55,y:440}, waterStart:{x:100,y:440},
  },
  // ── Level 12 ── Checkerboard jumps
  {
    platforms: mkBase([
      p(40,420,60), p(160,390,60), p(280,360,60), p(400,330,60), p(520,360,60), p(640,390,60), p(760,360,60),
      p(100,300,60), p(220,270,60), p(340,240,60), p(460,210,60), p(580,240,60), p(700,270,60), p(820,240,40),
    ]),
    hazards:  [lava(110,430,40),water(230,430,40),poison(390,430,40),lava(580,430,40),water(700,430,40)],
    gems:     [fg(55,390),fg(290,330),fg(470,180),wg(170,360),wg(590,210),wg(820,210)],
    doors:    doors(820,160),
    fireStart:{x:55,y:440}, waterStart:{x:100,y:440},
  },
  // ── Level 13 ── Two towers
  {
    platforms: mkBase([
      p(40,420,80),p(40,340,80),p(40,260,80),p(40,180,80),p(40,100,80),
      p(760,420,80),p(760,340,80),p(760,260,80),p(760,180,80),p(760,100,80),
      p(200,300,160),p(530,300,160),p(350,200,180),
    ]),
    hazards:  [lava(130,430,200),water(560,430,180),poison(360,430,160)],
    gems:     [fg(55,70),fg(55,150),fg(360,170),wg(770,70),wg(770,150),wg(440,170)],
    doors:    doors(400,120),
    fireStart:{x:55,y:440}, waterStart:{x:770,y:440},
  },
  // ── Level 14 ── Long horizontal run
  {
    platforms: mkBase([
      p(40,380,50),p(130,350,50),p(220,320,50),p(310,350,50),p(400,320,50),
      p(490,290,50),p(580,320,50),p(670,290,50),p(760,260,80),
    ]),
    hazards:  [lava(100,430,110),water(230,430,60),lava(320,430,60),water(440,430,60),poison(560,430,60),lava(680,430,70)],
    gems:     [fg(50,350),fg(225,290),fg(495,260),wg(315,320),wg(585,290),wg(770,230)],
    doors:    doors(820,180),
    fireStart:{x:55,y:410}, waterStart:{x:100,y:410},
  },
  // ── Level 15 ── Middle challenge
  {
    platforms: mkBase([
      p(40,420,60),p(160,380,60),p(280,340,60),p(400,300,60),p(520,260,60),
      p(640,300,60),p(760,260,80),
      p(100,300,60),p(220,260,60),p(460,220,60),p(580,220,60),
    ]),
    hazards:  [lava(110,430,40),water(250,430,40),poison(370,430,40),lava(500,430,40),water(660,430,90)],
    gems:     [fg(55,390),fg(110,270),fg(230,230),fg(460,190),wg(290,310),wg(530,230),wg(770,230)],
    doors:    doors(820,180),
    fireStart:{x:55,y:440}, waterStart:{x:100,y:440},
  },
  // ── Level 16 ── Poison flood floor
  {
    platforms: mkBase([
      p(40,410,60),p(150,370,60),p(260,330,60),p(370,290,60),p(480,250,60),
      p(590,290,60),p(700,330,60),p(810,290,50),
    ]),
    hazards:  [poison(40,430,820,30)],
    gems:     [fg(55,380),fg(270,300),fg(490,220),wg(165,340),wg(600,260),wg(815,260)],
    doors:    doors(820,210),
    fireStart:{x:55,y:430}, waterStart:{x:100,y:430},
  },
  // ── Level 17 ── Crisscross
  {
    platforms: mkBase([
      p(40,420,60),p(160,370,60),p(280,420,60),p(400,370,60),p(520,420,60),p(640,370,60),p(760,420,60),
      p(100,310,60),p(220,260,60),p(340,310,60),p(460,260,60),p(580,310,60),p(700,260,60),p(820,310,40),
    ]),
    hazards:  [lava(110,430,40),water(320,430,70),lava(540,430,70),poison(730,430,60)],
    gems:     [fg(55,390),fg(230,230),fg(470,230),wg(170,280),wg(590,280),wg(820,280)],
    doors:    doors(820,230),
    fireStart:{x:55,y:440}, waterStart:{x:100,y:440},
  },
  // ── Level 18 ── Bouncy towers
  {
    platforms: mkBase([
      p(40,400,50),p(40,320,50),p(40,240,50),p(40,160,50),
      p(200,360,60),p(310,300,60),p(420,240,60),p(530,300,60),p(640,360,60),
      p(760,400,50),p(760,320,50),p(760,240,50),p(760,160,50),
    ]),
    hazards:  [lava(100,430,90),water(380,430,90),poison(660,430,90)],
    gems:     [fg(50,130),fg(310,270),fg(430,210),wg(770,130),wg(540,270),wg(650,330)],
    doors:    doors(390,160),
    fireStart:{x:50,y:420}, waterStart:{x:760,y:420},
  },
  // ── Level 19 ── Spiral climb
  {
    platforms: mkBase([
      p(40,420,200),p(280,380,200),p(40,320,200),p(280,260,200),
      p(40,200,200),p(280,140,200),p(520,140,200),p(700,200,160),
      p(520,260,80),p(660,320,80),p(720,380,80),
    ]),
    hazards:  [lava(250,430,20),poison(500,430,20),water(680,390,40,30),lava(540,270,20,30)],
    gems:     [fg(50,390),fg(290,350),fg(50,290),fg(290,230),wg(50,170),wg(290,110),wg(530,110)],
    doors:    doors(760,120),
    fireStart:{x:55,y:440}, waterStart:{x:100,y:440},
  },
  // ── Level 20 ── Grand milestone
  {
    platforms: mkBase([
      p(40,420,60),p(140,390,50),p(230,360,50),p(320,330,50),p(410,300,50),
      p(500,270,50),p(590,240,50),p(680,210,50),p(770,180,80),
      p(200,420,30),p(450,420,30),p(660,420,30),
      p(100,280,50),p(300,240,50),p(480,200,50),
    ]),
    hazards:  [lava(110,430,80),water(240,430,70),poison(380,430,60),lava(520,430,80),water(680,430,80)],
    gems:     [fg(55,390),fg(105,250),fg(305,210),fg(485,170),wg(230,330),wg(415,270),wg(780,150)],
    doors:    doors(820,100),
    fireStart:{x:55,y:440}, waterStart:{x:100,y:440},
  },
  // ── Level 21 ── Narrow catwalks
  {
    platforms: mkBase([
      p(40,420,40),p(110,400,30),p(170,380,30),p(230,360,30),p(290,340,30),p(350,320,30),
      p(410,300,30),p(470,280,30),p(530,300,30),p(590,320,30),p(650,300,30),p(710,280,30),p(780,260,80),
    ]),
    hazards:  [lava(90,430,70),water(200,430,50),poison(300,430,50),lava(450,430,60),water(620,430,80),poison(730,430,40)],
    gems:     [fg(45,390),fg(295,310),fg(475,250),wg(235,330),wg(595,290),wg(785,230)],
    doors:    doors(820,180),
    fireStart:{x:48,y:440}, waterStart:{x:90,y:440},
  },
  // ── Level 22 ── Lava lake crossing
  {
    platforms: mkBase([
      p(40,420,60),p(160,400,40),p(250,380,40),p(340,360,40),p(430,340,40),
      p(520,360,40),p(610,380,40),p(700,360,40),p(790,340,70),
      p(200,300,60),p(420,280,60),p(640,300,60),
    ]),
    hazards:  [lava(40,430,820,30)],
    gems:     [fg(55,390),fg(205,270),fg(430,250),wg(260,350),wg(645,270),wg(795,310)],
    doors:    doors(820,260),
    fireStart:{x:55,y:440}, waterStart:{x:100,y:440},
  },
  // ── Level 23 ── Double helix
  {
    platforms: mkBase([
      p(40,420,60),p(200,380,60),p(360,340,60),p(520,300,60),p(680,260,60),p(820,220,40),
      p(120,360,60),p(280,320,60),p(440,280,60),p(600,240,60),p(760,200,60),
    ]),
    hazards:  [lava(110,430,80),water(290,430,60),poison(460,430,60),lava(630,430,70),water(760,430,60)],
    gems:     [fg(55,390),fg(365,310),fg(685,230),wg(205,350),wg(525,270),wg(825,190)],
    doors:    doors(820,140),
    fireStart:{x:55,y:440}, waterStart:{x:100,y:440},
  },
  // ── Level 24 ── Suspended islands
  {
    platforms: mkBase([
      p(40,380,80),p(180,320,80),p(320,260,80),p(460,320,80),p(600,260,80),p(740,200,80),
      p(110,260,60),p(390,200,60),p(670,140,60),
    ]),
    hazards:  [lava(130,430,180),water(360,430,170),poison(590,430,170)],
    gems:     [fg(50,350),fg(115,230),fg(325,230),wg(325,170),wg(465,290),wg(750,170)],
    doors:    doors(820,120),
    fireStart:{x:55,y:410}, waterStart:{x:100,y:410},
  },
  // ── Level 25 ── Quarter milestone: ramps
  {
    platforms: mkBase([
      p(40,420,80),p(160,400,60),p(260,370,60),p(360,340,60),p(460,310,60),p(560,280,60),
      p(660,250,60),p(760,220,80),
      p(200,280,60),p(380,240,60),p(560,200,60),
    ]),
    hazards:  [lava(130,430,60),water(270,430,80),poison(430,430,80),lava(590,430,80),water(740,430,50)],
    gems:     [fg(50,390),fg(205,250),fg(565,170),wg(365,310),wg(385,210),wg(765,190)],
    doors:    doors(820,140),
    fireStart:{x:55,y:440}, waterStart:{x:100,y:440},
  },
  // ── Level 26 ── Gauntlet run
  {
    platforms: mkBase([
      p(40,420,50),p(130,400,40),p(210,380,40),p(290,360,40),p(370,340,40),p(450,310,40),
      p(530,340,40),p(610,310,40),p(690,280,40),p(770,250,80),
      p(160,310,40),p(320,280,40),p(490,260,40),
    ]),
    hazards:  [lava(100,430,60),water(200,430,60),poison(310,430,50),lava(410,430,60),water(560,430,60),poison(700,430,60)],
    gems:     [fg(50,390),fg(165,280),fg(455,280),wg(295,330),wg(495,230),wg(775,220)],
    doors:    doors(820,170),
    fireStart:{x:55,y:440}, waterStart:{x:100,y:440},
  },
  // ── Level 27 ── Reverse path (doors on left)
  {
    platforms: mkBase([
      p(40,200,80),p(160,260,80),p(280,320,80),p(400,280,80),p(520,240,80),
      p(640,300,80),p(760,360,80),p(760,420,80),
    ]),
    hazards:  [lava(250,430,80),water(430,430,80),poison(600,430,80)],
    gems:     [fg(55,170),fg(285,290),fg(525,210),wg(165,230),wg(405,250),wg(770,330)],
    doors:    [{ x:40, y:120, w:30, h:70, type:'fire' },{ x:73, y:120, w:30, h:70, type:'water' }],
    fireStart:{x:770,y:390}, waterStart:{x:810,y:390},
  },
  // ── Level 28 ── Tiny platforms gauntlet
  {
    platforms: mkBase([
      p(40,420,50),p(120,400,30),p(185,375,30),p(245,350,30),p(305,325,30),p(365,300,30),
      p(425,275,30),p(485,250,30),p(545,275,30),p(605,300,30),p(665,275,30),p(725,250,30),p(790,225,70),
    ]),
    hazards:  [lava(100,430,40),water(180,430,40),poison(300,430,40),lava(430,430,40),water(560,430,40),poison(680,430,40)],
    gems:     [fg(50,390),fg(310,295),fg(430,245),wg(250,320),wg(550,245),wg(795,195)],
    doors:    doors(820,145),
    fireStart:{x:55,y:440}, waterStart:{x:100,y:440},
  },
  // ── Level 29 ── The maze
  {
    platforms: mkBase([
      p(40,380,140),p(220,340,140),p(400,300,140),p(580,340,140),p(760,380,100),
      p(120,280,100),p(300,240,100),p(480,200,100),p(660,240,80),
      p(200,180,60),p(540,160,60),p(720,180,60),
    ]),
    hazards:  [lava(190,430,20),water(390,430,20),poison(580,430,20),lava(300,350,20,30),water(520,310,20,30)],
    gems:     [fg(55,350),fg(125,250),fg(485,170),wg(305,210),wg(545,130),wg(770,350)],
    doors:    doors(820,300),
    fireStart:{x:55,y:410}, waterStart:{x:100,y:410},
  },
  // ── Level 30 ── FINAL BOSS level
  {
    platforms: mkBase([
      // Bottom tier
      p(40,420,60),p(200,400,50),p(300,380,50),p(400,360,50),p(500,380,50),p(600,400,50),p(760,420,60),
      // Middle tier
      p(80,300,70),p(220,270,70),p(360,240,70),p(500,270,70),p(640,300,70),p(760,270,70),
      // Upper tier
      p(120,190,70),p(280,160,70),p(440,130,70),p(600,160,70),p(760,130,70),
      // Top platforms
      p(200,80,80),p(560,80,80),p(380,50,100),
    ]),
    hazards:  [
      lava(110,430,80),water(270,430,60),poison(390,430,100),lava(570,430,80),water(700,430,50),
      lava(160,310,50,30),water(460,310,50,30),poison(300,250,50,30),poison(620,250,50,30),
      lava(200,200,50,30),water(600,200,50,30),
    ],
    gems:     [
      fg(55,390),fg(85,270),fg(125,160),fg(285,130),fg(445,100),
      wg(765,390),wg(765,240),wg(765,100),wg(605,130),wg(385,20),
    ],
    doors:    doors(400,380,80),
    fireStart:{x:55,y:440}, waterStart:{x:760,y:440},
  },
];

// ============================
// PLAYER CLASS
// ============================
class Player {
  constructor(role) {
    this.role = role;
    this.x = 100; this.y = 400;
    this.w = 26; this.h = 34;
    this.vx = 0; this.vy = 0;
    this.onGround = false;
    this.alive = true;
    this.inDoor = false;
    this.facing = 1; // 1 = right, -1 = left
    this.animFrame = 0;
    this.animTimer = 0;
    this.deathTimer = 0;
  }

  get color() { return this.role === 'fire' ? '#ff5722' : '#29b6f6'; }
  get glowColor() { return this.role === 'fire' ? 'rgba(255,87,34,0.6)' : 'rgba(41,182,246,0.6)'; }
  get darkColor() { return this.role === 'fire' ? '#bf360c' : '#0277bd'; }
  get eyeColor() { return this.role === 'fire' ? '#fff3e0' : '#e1f5fe'; }

  reset(level) {
    const pos = this.role === 'fire' ? LEVELS[level].fireStart : LEVELS[level].waterStart;
    this.x = pos.x; this.y = pos.y;
    this.vx = 0; this.vy = 0;
    this.alive = true; this.inDoor = false;
    this.deathTimer = 0;
  }

  update(keys, platforms, hazards, gems, doors) {
    if (!this.alive) {
      this.deathTimer++;
      return;
    }

    // Animation
    this.animTimer++;
    if (this.animTimer > 8) { this.animTimer = 0; this.animFrame = (this.animFrame + 1) % 4; }

    // Movement
    const speed = 3.5;
    const jumpForce = -10;
    const gravity = 0.45;

    let leftKey, rightKey, jumpKey;
    if (this.role === 'fire') {
      leftKey  = keys['ArrowLeft'];
      rightKey = keys['ArrowRight'];
      jumpKey  = keys['ArrowUp'];
    } else {
      leftKey  = keys['a'] || keys['A'];
      rightKey = keys['d'] || keys['D'];
      jumpKey  = keys['w'] || keys['W'];
    }

    if (leftKey)  { this.vx = -speed; this.facing = -1; }
    else if (rightKey) { this.vx = speed; this.facing = 1; }
    else this.vx *= 0.7;

    if (jumpKey && this.onGround) this.vy = jumpForce;

    this.vy += gravity;
    this.x += this.vx;
    this.y += this.vy;
    this.onGround = false;

    // Platform collision
    for (const p of platforms) {
      if (this.x + this.w > p.x && this.x < p.x + p.w &&
          this.y + this.h > p.y && this.y + this.h < p.y + p.h + 12 && this.vy >= 0) {
        this.y = p.y - this.h;
        this.vy = 0;
        this.onGround = true;
      }
      // Side collisions
      if (this.y + this.h > p.y + 5 && this.y < p.y + p.h - 5) {
        if (this.x + this.w > p.x && this.x + this.w < p.x + 12 && this.vx > 0) {
          this.x = p.x - this.w; this.vx = 0;
        }
        if (this.x < p.x + p.w && this.x > p.x + p.w - 12 && this.vx < 0) {
          this.x = p.x + p.w; this.vx = 0;
        }
      }
    }

    // Hazard collision
    for (const h of hazards) {
      if (this.x + this.w - 4 > h.x && this.x + 4 < h.x + h.w &&
          this.y + this.h > h.y && this.y < h.y + h.h) {
        const lethal = (h.type === 'lava' && this.role === 'water') ||
                       (h.type === 'water' && this.role === 'fire') ||
                       h.type === 'poison';
        if (lethal) this.alive = false;
      }
    }

    // Gem collection
    for (const g of gems) {
      if (!g.collected && g.color === this.role &&
          Math.abs(this.x + this.w/2 - (g.x + 8)) < 20 &&
          Math.abs(this.y + this.h/2 - (g.y + 8)) < 20) {
        g.collected = true;
      }
    }

    // Door check
    for (const d of doors) {
      if (d.type === this.role &&
          this.x + this.w > d.x && this.x < d.x + d.w &&
          this.y + this.h > d.y && this.y < d.y + d.h) {
        this.inDoor = true;
      }
    }

    // Bounds
    this.x = Math.max(0, Math.min(canvas.width - this.w, this.x));
    if (this.y > canvas.height) this.alive = false;
  }

  draw(ctx) {
    const px = Math.round(this.x), py = Math.round(this.y);

    if (!this.alive) {
      // Death flash
      if (this.deathTimer % 6 < 3) {
        ctx.globalAlpha = 0.5;
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(px + this.w/2, py + this.h/2, 16, 0, Math.PI*2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      return;
    }

    // Glow
    ctx.shadowColor = this.glowColor;
    ctx.shadowBlur = 16;

    // Body
    ctx.fillStyle = this.color;
    ctx.beginPath();
    // Slightly rounded rect for body
    const r = 5;
    ctx.moveTo(px + r, py);
    ctx.lineTo(px + this.w - r, py);
    ctx.quadraticCurveTo(px + this.w, py, px + this.w, py + r);
    ctx.lineTo(px + this.w, py + this.h - r);
    ctx.quadraticCurveTo(px + this.w, py + this.h, px + this.w - r, py + this.h);
    ctx.lineTo(px + r, py + this.h);
    ctx.quadraticCurveTo(px, py + this.h, px, py + this.h - r);
    ctx.lineTo(px, py + r);
    ctx.quadraticCurveTo(px, py, px + r, py);
    ctx.closePath();
    ctx.fill();

    // Darker shade (direction indicator)
    ctx.fillStyle = this.darkColor;
    if (this.facing === 1) {
      ctx.fillRect(px + this.w - 6, py + 4, 6, this.h - 8);
    } else {
      ctx.fillRect(px, py + 4, 6, this.h - 8);
    }

    // Head / flame or droplet icon
    ctx.shadowBlur = 0;
    if (this.role === 'fire') {
      // Flame on head
      ctx.fillStyle = '#ffab40';
      ctx.beginPath();
      ctx.moveTo(px + this.w/2, py - 10);
      ctx.bezierCurveTo(px + this.w/2 + 8, py - 4, px + this.w/2 + 4, py + 2, px + this.w/2, py);
      ctx.bezierCurveTo(px + this.w/2 - 4, py + 2, px + this.w/2 - 8, py - 4, px + this.w/2, py - 10);
      ctx.fill();
    } else {
      // Water droplet on head
      ctx.fillStyle = '#80d8ff';
      ctx.beginPath();
      ctx.arc(px + this.w/2, py - 6, 5, 0, Math.PI*2);
      ctx.fill();
    }

    // Eyes
    ctx.shadowBlur = 0;
    const eyeOffX = this.facing === 1 ? 6 : 4;
    ctx.fillStyle = '#111';
    ctx.beginPath();
    ctx.arc(px + eyeOffX + 2, py + 12, 3, 0, Math.PI*2);
    ctx.fill();
    ctx.fillStyle = this.eyeColor;
    ctx.beginPath();
    ctx.arc(px + eyeOffX + 3, py + 11, 1.2, 0, Math.PI*2);
    ctx.fill();

    // Legs animation
    ctx.fillStyle = this.darkColor;
    const legSwing = this.onGround ? Math.sin(this.animFrame * 1.5) * 3 : 0;
    ctx.fillRect(px + 4, py + this.h, 7, 4 + legSwing);
    ctx.fillRect(px + this.w - 11, py + this.h, 7, 4 - legSwing);

    ctx.shadowBlur = 0;
  }
}

// ============================
// GAME STATE
// ============================
let currentLevel = 0;
let levelData = null;
let fire  = new Player('fire');
let water = new Player('water');
let keys  = {};
let bothInDoor = false;
let levelCompleteTimer = 0;
let particles = [];

function loadLevel(idx) {
  currentLevel = idx;
  levelData = JSON.parse(JSON.stringify(LEVELS[idx])); // deep copy
  fire.reset(idx);
  water.reset(idx);
  bothInDoor = false;
  levelCompleteTimer = 0;
  particles = [];
  document.getElementById('level-display').textContent = idx + 1;
}

// ============================
// PARTICLES
// ============================
function spawnParticles(x, y, color, count = 8) {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 / count) * i + Math.random() * 0.5;
    particles.push({
      x, y,
      vx: Math.cos(angle) * (2 + Math.random() * 3),
      vy: Math.sin(angle) * (2 + Math.random() * 3) - 2,
      color,
      life: 1,
      size: 3 + Math.random() * 4,
    });
  }
}

// ============================
// DRAW FUNCTIONS
// ============================
function drawBackground() {
  // Sky gradient
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, '#0a0a18');
  grad.addColorStop(1, '#12121f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle grid lines
  ctx.strokeStyle = 'rgba(255,255,255,0.02)';
  ctx.lineWidth = 1;
  for (let x = 0; x < canvas.width; x += 40) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
  }
  for (let y = 0; y < canvas.height; y += 40) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
  }
}

function drawPlatform(p) {
  ctx.fillStyle = p.color;
  ctx.fillRect(p.x, p.y, p.w, p.h);
  ctx.fillStyle = 'rgba(255,255,255,0.07)';
  ctx.fillRect(p.x, p.y, p.w, 3);
}

function drawHazard(h) {
  const colors = {
    lava:   { top: '#ff5722', mid: '#ff8a65', glow: 'rgba(255,87,34,0.5)' },
    water:  { top: '#0288d1', mid: '#29b6f6', glow: 'rgba(2,136,209,0.5)' },
    poison: { top: '#4caf50', mid: '#81c784', glow: 'rgba(76,175,80,0.5)' },
  };
  const c = colors[h.type];

  ctx.shadowColor = c.glow;
  ctx.shadowBlur = 12;

  const grad = ctx.createLinearGradient(h.x, h.y, h.x, h.y + h.h);
  grad.addColorStop(0, c.mid);
  grad.addColorStop(1, c.top);
  ctx.fillStyle = grad;
  ctx.fillRect(h.x, h.y, h.w, h.h);

  // Animated surface bubbles
  const t = Date.now() / 400;
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  for (let i = 0; i < 4; i++) {
    const bx = h.x + (i * (h.w/4)) + Math.sin(t + i) * 4;
    const by = h.y + 4 + Math.sin(t * 1.5 + i) * 3;
    ctx.beginPath();
    ctx.arc(bx, by, 3, 0, Math.PI);
    ctx.fill();
  }

  ctx.shadowBlur = 0;
}

function drawGem(g) {
  if (g.collected) return;
  const t = Date.now() / 600;
  const bobY = Math.sin(t + g.x) * 3;
  const gx = g.x, gy = g.y + bobY;

  ctx.shadowColor = g.color === 'fire' ? '#ff5722' : '#29b6f6';
  ctx.shadowBlur = 14;
  ctx.fillStyle = g.color === 'fire' ? '#ff8a65' : '#80d8ff';

  // Diamond shape
  ctx.beginPath();
  ctx.moveTo(gx + 8, gy);
  ctx.lineTo(gx + 16, gy + 8);
  ctx.lineTo(gx + 8, gy + 16);
  ctx.lineTo(gx, gy + 8);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath();
  ctx.moveTo(gx + 8, gy + 2);
  ctx.lineTo(gx + 13, gy + 7);
  ctx.lineTo(gx + 8, gy + 5);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
}

function drawDoor(d) {
  const fc = d.type === 'fire' ? '#ff5722' : '#29b6f6';
  const isOpen = d.type === 'fire'
    ? levelData.gems.filter(g => g.color === 'fire').every(g => g.collected)
    : levelData.gems.filter(g => g.color === 'water').every(g => g.collected);

  ctx.shadowColor = isOpen ? fc : '#333';
  ctx.shadowBlur = isOpen ? 16 : 4;

  ctx.fillStyle = isOpen ? fc : '#2a2a3a';
  ctx.fillRect(d.x, d.y, d.w, d.h);

  // Door frame
  ctx.strokeStyle = isOpen ? 'rgba(255,255,255,0.4)' : '#333';
  ctx.lineWidth = 2;
  ctx.strokeRect(d.x, d.y, d.w, d.h);

  // Knob
  ctx.fillStyle = isOpen ? 'rgba(255,255,255,0.5)' : '#444';
  ctx.beginPath();
  ctx.arc(d.x + (d.type === 'fire' ? d.w - 5 : 5), d.y + d.h/2, 3, 0, Math.PI*2);
  ctx.fill();

  ctx.shadowBlur = 0;
}

function drawParticles() {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx; p.y += p.vy; p.vy += 0.1; p.life -= 0.04;
    if (p.life <= 0) { particles.splice(i, 1); continue; }
    ctx.globalAlpha = p.life;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI*2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

function drawHUD() {
  const fireGems  = levelData.gems.filter(g => g.color === 'fire');
  const waterGems = levelData.gems.filter(g => g.color === 'water');
  const fireCollected  = fireGems.filter(g => g.collected).length;
  const waterCollected = waterGems.filter(g => g.collected).length;

  // Fire gems
  ctx.font = 'bold 12px Nunito';
  ctx.fillStyle = '#ff8a65';
  ctx.fillText(`🔥 ${fireCollected}/${fireGems.length}`, 50, 30);
  ctx.fillStyle = '#80d8ff';
  ctx.fillText(`💧 ${waterCollected}/${waterGems.length}`, 50, 48);
}

// ============================
// MAIN GAME LOOP
// ============================
let lastTime = 0;
function gameLoop(timestamp) {
  if (!gameStarted) { requestAnimationFrame(gameLoop); return; }

  drawBackground();

  if (!levelData) { requestAnimationFrame(gameLoop); return; }

  // Draw platforms
  for (const p of levelData.platforms) drawPlatform(p);

  // Draw hazards
  for (const h of levelData.hazards) drawHazard(h);

  // Draw gems
  for (const g of levelData.gems) drawGem(g);

  // Draw doors
  for (const d of levelData.doors) drawDoor(d);

  // Update MY player
  const me = myRole === 'fire' ? fire : water;
  me.update(keys, levelData.platforms, levelData.hazards, levelData.gems, levelData.doors);

  // Send state to server
  socket.emit('playerUpdate', {
    room: roomCode,
    role: myRole,
    x: me.x, y: me.y,
    vx: me.vx, vy: me.vy,
    alive: me.alive,
    inDoor: me.inDoor,
    facing: me.facing,
    animFrame: me.animFrame,
    gems: levelData.gems,
  });

  // Gem particle effects
  for (const g of levelData.gems) {
    if (g.collected && !g._sparkled) {
      g._sparkled = true;
      spawnParticles(g.x + 8, g.y + 8, g.color === 'fire' ? '#ff8a65' : '#80d8ff');
    }
  }

  // Death check — respawn after delay
  if (!me.alive && me.deathTimer > 60) {
    me.reset(currentLevel);
    socket.emit('respawn', { room: roomCode, role: myRole });
  }

  // Level complete check
  if (fire.inDoor && water.inDoor && !bothInDoor) {
    bothInDoor = true;
    levelCompleteTimer = 0;
    spawnParticles(canvas.width/2, canvas.height/2, '#ffab40', 20);
    spawnParticles(canvas.width/2, canvas.height/2, '#80d8ff', 20);
    socket.emit('levelComplete', { room: roomCode, level: currentLevel });
  }

  // Draw players
  fire.draw(ctx);
  water.draw(ctx);

  // Particles
  drawParticles();

  // HUD
  drawHUD();

  // Level complete banner
  if (bothInDoor) {
    levelCompleteTimer++;
    const alpha = Math.min(1, levelCompleteTimer / 30);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(10,10,20,0.7)';
    ctx.fillRect(0, canvas.height/2 - 50, canvas.width, 100);
    ctx.globalAlpha = 1;
    ctx.font = 'bold 28px "Press Start 2P"';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffab40';
    ctx.shadowColor = '#ffab40';
    ctx.shadowBlur = 20;
    ctx.fillText('LEVEL COMPLETE!', canvas.width/2, canvas.height/2 + 10);
    ctx.shadowBlur = 0;
    ctx.textAlign = 'left';
  }

  requestAnimationFrame(gameLoop);
}
requestAnimationFrame(gameLoop);

// ============================
// KEYBOARD
// ============================
window.addEventListener('keydown', e => {
  keys[e.key] = true;
  e.preventDefault();
});
window.addEventListener('keyup', e => {
  keys[e.key] = false;
});

// ============================
// SOCKET EVENTS
// ============================
socket.on('roomJoined', ({ room, players }) => {
  roomCode = room;
  document.getElementById('room-display').textContent = room;
  document.getElementById('lobby').style.display = 'none';
  document.getElementById('game-wrapper').style.display = 'flex';
  loadLevel(0);

  if (players >= 2) {
    startGame();
  } else {
    showOverlay('⏳ WAITING FOR\nSECOND PLAYER...', 'Share your room code with a friend');
  }
});

socket.on('playerJoined', ({ players }) => {
  if (players >= 2) startGame();
});

socket.on('playerLeft', () => {
  gameStarted = false;
  showOverlay('⚠️ PLAYER\nDISCONNECTED', 'Waiting for them to rejoin...');
});

socket.on('remoteUpdate', ({ role, x, y, facing, animFrame, alive, inDoor, gems }) => {
  const remote = role === 'fire' ? fire : water;
  if (role !== myRole) {
    remote.x = x; remote.y = y;
    remote.facing = facing;
    remote.animFrame = animFrame;
    remote.alive = alive;
    remote.inDoor = inDoor;
    // Merge gem states (union of collected)
    if (gems && levelData) {
      for (let i = 0; i < gems.length; i++) {
        if (gems[i].collected) levelData.gems[i].collected = true;
      }
    }
  }
});

socket.on('remoteRespawn', ({ role }) => {
  const remote = role === 'fire' ? fire : water;
  remote.reset(currentLevel);
});

socket.on('goNextLevel', ({ level }) => {
  const next = level + 1;
  if (next < LEVELS.length) {
    setTimeout(() => {
      loadLevel(next);
    }, 2000);
  } else {
    setTimeout(() => {
      gameStarted = false;
      showOverlay(`🏆 YOU WIN!\nALL 30 LEVELS CLEAR!`, '🔥💧 Amazing teamwork! You are legends!');
      document.getElementById('overlay-btn').style.display = 'none';
    }, 2000);
  }
});

socket.on('error', ({ msg }) => {
  setStatus(msg, 'error');
});

// ============================
// UI FUNCTIONS
// ============================
function selectRole(role) {
  myRole = role;
  document.getElementById('btn-fire').classList.toggle('active', role === 'fire');
  document.getElementById('btn-water').classList.toggle('active', role === 'water');
}

function joinRoom() {
  const input = document.getElementById('room-input').value.trim().toUpperCase();
  if (!input) { setStatus('Enter a room code!', 'error'); return; }
  roomCode = input;
  setStatus('Connecting...', 'info');
  socket.emit('joinRoom', { room: input, role: myRole });
}

function randomRoom() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  document.getElementById('room-input').value = code;
}

function leaveRoom() {
  socket.emit('leaveRoom', { room: roomCode });
  location.reload();
}

function copyRoomCode() {
  navigator.clipboard.writeText(roomCode).then(() => {
    const btn = event.target;
    btn.textContent = '✅ COPIED!';
    setTimeout(() => btn.textContent = '📋 COPY ROOM CODE', 2000);
  });
}

function nextLevel() {
  socket.emit('requestNextLevel', { room: roomCode, level: currentLevel });
}

function startGame() {
  gameStarted = true;
  hideOverlay();
  // Update dots
  document.getElementById('dot-fire').className  = 'dot fire';
  document.getElementById('dot-water').className = 'dot water';
}

function showOverlay(title, sub) {
  document.getElementById('overlay-title').innerHTML = title.replace('\n', '<br>');
  document.getElementById('overlay-sub').textContent = sub;
  document.getElementById('game-overlay').classList.remove('hidden');
}

function hideOverlay() {
  document.getElementById('game-overlay').classList.add('hidden');
}

function setStatus(msg, type = '') {
  const el = document.getElementById('status-msg');
  el.textContent = msg;
  el.className = type;
}

// Enter key to join
document.getElementById('room-input').addEventListener('keydown', e => {
  if (e.key === 'Enter') joinRoom();
});
