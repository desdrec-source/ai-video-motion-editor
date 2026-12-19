// "The 3-Week Window": from the TCRL YouTube Q&A, Dec 2026 (clip 01, 3 weeks to first sale).
// Worked example for the sketch-mindmap skill. Canvas is ~2000x1400; the engine re-fits
// the frame with even padding, so only relative positions matter.
// CREDIT = "…";   // uncomment to change the credit line ("" hides it)
// ---------- layout ----------

// 1. THE CLOCK STARTS (orange, top-left)
let P = [[860, 610], [760, 500], [640, 430], [460, 380]];
branch(P, 50, 20, ORANGE); label(P, "THE CLOCK STARTS", 36);
branch([[460, 380], [380, 360], [300, 330], [215, 300]], 20, 7, ORANGE);
branch([[460, 380], [470, 310], [510, 260], [575, 235]], 18, 7, ORANGE);
stopwatch(150, 175, 64);
leaf(240, 375, ["2–3 WEEKS TO", "THEIR FIRST", "PURCHASE"]);
leaf(595, 245, ["DON'T JUST HOPE", "THEY'LL BUY"], "start");
cloud(700, 100, 230, 95, ["fingers crossed", "they'll buy..."], 28, "left");
cross(905, 165, .75);

// 2. GET THEM ON A CALL (pink, top-right)
P = [[1140, 610], [1240, 500], [1360, 430], [1540, 380]];
branch(P, 50, 20, PINK); label(P, "GET THEM ON A CALL", 36);
branch([[1540, 380], [1500, 300], [1440, 250], [1360, 215]], 18, 7, PINK);
branch([[1540, 380], [1620, 340], [1700, 300], [1770, 250]], 18, 7, PINK);
branch([[1540, 380], [1640, 420], [1720, 450], [1790, 470]], 18, 7, PINK);
leaf(1250, 225, ["NOT SELLING!"]);
cloud(1180, 110, 300, 105, ["Is this someone", "I can help?"], 30, "right");
leaf(1810, 300, ["FREE 15-MIN", "CALL"], "start");
phone(1880, 150);
leaf(1810, 470, ["RUNS OVER?", "THAT'S FINE"], "start");
tick(1950, 560, .8);

// 3. NO TIME? SEND A DM (cyan, right-bottom)
P = [[1245, 800], [1350, 855], [1440, 910], [1540, 950]];
branch(P, 46, 20, CYAN); label(P, "NO TIME? DM THEM", 34, -1, 36);
branch([[1540, 950], [1600, 920], [1650, 890], [1700, 860]], 18, 7, CYAN);
branch([[1540, 950], [1590, 1020], [1640, 1080], [1700, 1120]], 18, 7, CYAN);
leaf(1715, 870, ["A REAL MESSAGE", "FROM YOU"], "start");
speech(1840, 745, 230, 100, ["Hi! It's me,", "not a bot :)"], 28, 1);
tick(1935, 920, .7);
leaf(1715, 1140, ["NOT JUST THE", "AUTO-WELCOME"], "start");
robot(1880, 1310); cross(1880, 1290, .9);

// 4. SORT INTO 2 BUCKETS (green, bottom)
P = [[1040, 820], [1080, 940], [1150, 1020], [1260, 1070]];
branch(P, 46, 20, GREEN); label(P, "2 BUCKETS", 34, 1, 40);
branch([[1260, 1070], [1200, 1110], [1120, 1140], [1040, 1150]], 18, 7, GREEN);
branch([[1260, 1070], [1310, 1105], [1360, 1125], [1410, 1135]], 18, 7, GREEN);
leaf(900, 1150, ["CAN'T HELP:", "WELCOME THEM ANYWAY"]);
bucket(890, 1322, "#BDBDBD"); smiley(890, 1332, 26, "#FFE45C", .6);
leaf(1530, 1150, ["CAN HELP:", "ENGAGE → OFFER"]);
bucket(1440, 1320, GREEN); tick(1440, 1320, .6);
moneybag(1600, 1315);

// 5. THE PAYOFF (blue, left-bottom)
P = [[850, 790], [740, 880], [640, 930], [470, 980]];
branch(P, 50, 20, BLUE); label(P, "THE PAYOFF", 36);
branch([[470, 980], [400, 950], [330, 920], [270, 880]], 18, 7, BLUE);
branch([[470, 980], [420, 1050], [360, 1110], [290, 1150]], 18, 7, BLUE);
branch([[470, 980], [520, 1060], [560, 1120], [620, 1170]], 18, 7, BLUE);
leaf(190, 830, ["A MAP OF WHO", "YOU CAN SERVE"]);
mapIcon(170, 700);
leaf(200, 1190, ["THEY COMMENT,", "STICK AROUND", "& BUY"]);
smiley(110, 1330, 40); hearts(190, 1320);
leaf(600, 1240, ["YES, IT'S WORK...", "WORTH IT"]);
sweat(565, 1335); tick(645, 1335, .7);

// ---------- centre ----------
const C = $("center");
el("g", { id: "cbox", transform: "rotate(-2 1000 700)" }, C);
const cb = $("cbox");
el("rect", { x: 765, y: 585, width: 470, height: 240, fill: "#F7EC3B", stroke: INK, "stroke-width": 9 }, cb);
el("text", { x: 1000, y: 672, "text-anchor": "middle", "font-family": "Marker", "font-size": 56, fill: INK }, cb, "THE 3-WEEK");
el("text", { x: 1000, y: 742, "text-anchor": "middle", "font-family": "Marker", "font-size": 56, fill: INK }, cb, "WINDOW");
el("text", { x: 1000, y: 798, "text-anchor": "middle", "font-family": "Hand", "font-size": 32, fill: INK }, cb, "new member → buyer");
// pens on the box, like a desk sketch
el("g", { id: "pen", transform: "translate(-400 10) rotate(-150 1170 585)" }, C);
el("rect", { x: 1130, y: 572, width: 110, height: 24, rx: 6, fill: GREEN, stroke: INK, "stroke-width": 4 }, $("pen"));
el("path", { d: "M1130,572 L1102,584 L1130,596 Z", fill: "#f1d9a6", stroke: INK, "stroke-width": 4 }, $("pen"));

