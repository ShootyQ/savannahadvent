// The site plan is traced in image coordinates, north up. All positions flow through
// this shared transform so buildings, roads and landscaping stay registered.
const units = 20;
export const townWidth = 76;
export const townDepth = 39;
export const sitePoint = (x, y) => [(x - 768) / units, (y - 398) / units];

// Name, masonry, plan center, façade width/depth in plan pixels, frontage angle.
const stops = [
  ['The Bakery','#a06b58',386,268,67,40,1.22],
  ['The Bookshop','#476972',370,322,76,41,1.57],
  ['The Flower Shop','#995e62',348,373,84,42,1.63],
  ['The Takeout Window','#815048',358,411,51,19,1.57],
  ['The Sweet Shop','#8b4f55',352,458,53,45,1.48],
  ['The Tailor','#436561',369,529,76,47,1.06],
  ['The Cinema','#765150',520,224,76,74,.28],
  ['The Hardware Store','#766756',609,230,70,49,.14],
  ['The Café','#9a724f',688,224,60,59,.01],
  ['The Record Shop','#51455d',776,226,61,60,-.05],
  ['The Bath Shop','#5a7376',862,230,68,54,-.2],
  ['The Pizzeria','#995b48',947,239,74,61,-.42],
  ['The Stationery Shop','#5b697f',1132,249,75,37,-1.24],
  ['The Hotel','#846953',1121,323,139,80,-1.57],
  ['The Bottle Shop','#485d56',1154,389,76,26,-1.57],
  ['The Game Shop','#63485d',1118,431,76,29,-1.57],
  ['The Ornament Shop','#8d534b',1121,474,78,33,-1.42],
  ['The Theater','#81565b',1096,530,103,63,-1.19],
  ['The Corner Shop','#5d6e55',483,581,64,43,3.05],
  ['The Christmas Trolley','#526860',581,593,92,22,0],
  ['The Ice Cream Parlor','#886078',685,576,69,52,3.05],
  ['The Restaurant','#70574d',782,581,86,46,3.12],
  ['The Day Spa','#617578',888,575,63,54,-3.05],
  ['Your Front Door','#82574f',972,573,40,33,-2.87]
];

export const approachRoad = [[1128,785],[1134,809],[1155,846],[1168,891],[1170,928],
  [1204,979],[1252,1019],[1317,1046],[1384,1091],[1464,1154],[1531,1204],
  [1654,1238],[1780,1259],[1900,1298],[2035,1391],[2220,1520],[2430,1590]];

export const approachHomes = [
  [1221,917,42,27,-1.45],
  [1142,1019,43,31,1.04],
  [1264,974,53,31,-.67],
  [1233,1054,47,28,2.5],
  [1353,1018,50,30,-.73],
  [1342,1110,44,27,2.42],
  [1441,1074,47,30,-.72],
  [1427,1177,52,30,2.38],
  [1510,1139,43,29,-.79]
];

const cottages = [
  [100,72,43,27,-.42],[191,49,47,32,0],[268,114,45,29,.15],[202,152,45,30,0],
  [369,69,43,26,.09],[499,50,37,29,-.08],[570,90,44,29,.1],[634,62,42,29,0],
  [748,89,44,31,.14],[887,49,42,32,.09],[982,107,50,32,-.04],[1044,50,43,27,-.36],
  [1167,49,48,27,-.04],[1404,41,38,27,.05],[1484,629,37,31,.09],
  [1432,539,50,31,-.2],[1370,646,49,33,-.13],[1446,698,48,31,.15],
  [1327,762,43,27,-.22],[1256,666,43,30,-.23],[1229,730,43,31,.27],[1100,679,43,34,-.21],
  [125,688,36,23,.04],[115,734,46,28,.02],[397,746,39,20,.19],[461,663,49,27,-.08],
  [566,655,53,25,.07],[683,669,40,24,-.02],[802,674,45,26,-.06],[871,654,45,25,-.09],
  [943,727,49,26,.02],[997,716,33,24,-.12],
  ...approachHomes
];

const rowhouses = [
  ...[221,250,279,311,341,371,401].map((y,i) => [104-i*2,y,23,27,Math.PI/2+.08]),
  ...[261,289,317,345,374,403].map((y,i) => [192-i*2,y,20,24,Math.PI/2+.12]),
  ...[475,502,529,556,583,610].map(y => [88,y,18,28,Math.PI/2+.02]),
  ...[477,505,532,560,587].map((y,i) => [188+i*4,y,20,25,Math.PI/2+.10])
];

const civic = [
  ['St. Nicholas Church','#7b7e88',1287,122,48,76,0,'church'],
  ['Savannah Library','#8b7771',1410,161,83,40,.02,'library'],
  ['Oak Lane Market','#8c6557',1352,274,59,28,.41,'shop'],
  ['The Lantern Shop','#626c69',1319,291,36,23,.65,'shop'],
  ['Juniper Florist','#986e65',1303,324,33,23,1.15,'shop'],
  ['Pine & Paper','#706575',1300,368,28,25,1.55,'shop'],
  ['Willow Antiques','#8a695e',1295,408,36,31,1.57,'shop'],
  ['The Cobblers’ Shop','#6b777c',1295,445,39,29,1.40,'shop'],
  ['The Tea Room','#8b635e',1277,476,41,28,1.22,'shop'],
  ['Southside Grocer','#655e69',1262,503,37,28,1.1,'shop'],
  ['Park Lane Apartments','#6e6772',1405,445,59,44,-.25,'library'],
  ['The Garden House','#956e65',1433,365,62,32,.15,'home'],
  ['Trolley Works','#6e737c',621,714,80,40,.04,'shop'],
  ['The Carriage House','#77635d',1425,280,51,29,.02,'home']
];

const houseColors = ['#856a65','#6c747f','#886c58','#697a75','#8d6c71'];
const plan = [
  ...stops.map(row => [...row,'advent']),
  ...civic,
  ...cottages.map((row,i) => ['Cottage '+(i+1),houseColors[i%5],...row,'home']),
  ...rowhouses.map((row,i) => ['West Row · '+(i+1),houseColors[(i+2)%5],...row,'rowhouse'])
];

export const adventStops = stops.length;
export const places = plan.map(([name,color,px,py,width,depth,angle,type]) => {
  const [x,z] = sitePoint(px,py);
  // Buildings on the east/west edges use the short edge as the street frontage.
  const sideways = Math.abs(Math.cos(angle)) < .58 && type !== 'rowhouse';
  return {
    name,color,x,z,angle,type,
    width:(sideways ? depth : width)/units,
    depth:(sideways ? width : depth)/units
  };
});
