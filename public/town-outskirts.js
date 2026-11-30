import * as THREE from './vendor/three.module.min.js';
import {approachHomes,approachRoad,sitePoint} from './town-layout.js?v=20';
import {curve,railPoints,ribbon} from './town-streets.js?v=20';

const night = new THREE.Color('#151e32');
const snow = new THREE.Color('#e0e8ef');

function twilightAt(x,z) {
  const nx = Math.abs(x)/(40+2.4*Math.sin(z*.18));
  const nz = Math.abs(z)/(21+1.8*Math.sin(x*.18));
  return THREE.MathUtils.smoothstep((nx**8+nz**8)**(1/8),.8,3.65);
}

function snowColor(color,x,z) {
  const variation = .97 + .017*Math.sin(x*.29+z*.33) + .012*Math.sin(x*.11-z*.41);
  return color.copy(snow).multiplyScalar(variation).lerp(night,twilightAt(x,z));
}

function shadedRibbon(path,width,shade,offset=0) {
  const geometry = ribbon(path,width,offset);
  const points = geometry.attributes.position;
  const colors = [];
  const tint = new THREE.Color();
  const surface = new THREE.Color(shade);
  const background = new THREE.Color();
  for (let i=0;i<points.count;i++) {
    const x = points.getX(i);
    const z = points.getZ(i);
    const darkness = twilightAt(x,z);
    tint.copy(surface).lerp(night,darkness);
    // Match the snow at the limit of the view, where a road or river leaves the map.
    tint.lerp(snowColor(background,x,z),THREE.MathUtils.smoothstep(darkness,.82,1));
    colors.push(tint.r,tint.g,tint.b);
  }
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  return geometry;
}

// A continuous snowfield with an atmospheric falloff away from the original town.
function terrain() {
  const columns = 118;
  const rows = 88;
  const vertices = [];
  const colors = [];
  const faces = [];
  const tint = new THREE.Color();
  for (let row = 0; row <= rows; row++) {
    for (let col = 0; col <= columns; col++) {
      const x = (col/columns-.5)*386;
      const z = (row/rows-.5)*240;
      snowColor(tint,x,z);
      vertices.push(x,0,z);
      colors.push(tint.r,tint.g,tint.b);
      if (row && col) {
        const i = row*(columns+1)+col;
        faces.push(i-columns-2,i-1,i,i-columns-2,i,i-columns-1);
      }
    }
  }
  const mesh = new THREE.BufferGeometry();
  mesh.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  mesh.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  mesh.setIndex(faces);
  mesh.userData.groundGrid = {columns:columns+1,rows:rows+1};
  mesh.computeVertexNormals();
  return mesh;
}

export function buildOutskirts({piece,block,lamp,oak,gable,cone,cylinder,sphere,house}) {
  piece(terrain(),'#ffffff',0,.006,0,1,1,1,0,true);

  function surface(geometry,color,level,kind,shaded=false) {
    if (kind) geometry.userData.surface = kind;
    piece(geometry,color,0,level,0,1,1,1,0,shaded);
  }
  const pave = (path,width,color,level,kind) => surface(ribbon(path,width),color,level,kind);
  const shade = (path,width,color,level,offset=0,kind) =>
    surface(shadedRibbon(path,width,color,offset),'#ffffff',level,kind,true);
  function at(color,px,y,py,w,h,d,yaw=0) {
    const [x,z] = sitePoint(px,py);
    block(color,x,y,z,w,h,d,yaw);
  }
  const exits = [
    [[8,178],[-75,175],[-153,153],[-210,113],[-241,59],[-322,15],[-401,5],[-557,-18],
      [-742,-124],[-973,-228],[-1250,-260],[-1515,-380],[-2100,-505],[-2600,-630]],
    [[1519,241],[1573,256],[1624,294],[1651,307],[1696,317],[1789,314],[1901,286],[2010,263],
      [2225,310],[2460,278],[2690,185],[2874,169],[3210,73],[3595,-42],[4060,-138]],
    [[8,664],[-65,685],[-135,687],[-182,733],[-221,822],[-320,876],[-510,925],[-753,920],
      [-1010,866],[-1320,932],[-1750,906],[-2125,1000],[-2590,1070]]
  ].map(points => curve(points));
  const links = [
    [[1220,4],[1211,-60],[1238,-114],[1305,-136],[1354,-168],[1451,-198],[1514,-177],
      [1567,-132],[1602,-63]],
    [[1065,786],[1066,827],[1079,869],[1082,914],[1090,952],[1138,978],[1205,980]],
    [[1478,9],[1501,-46],[1549,-68],[1602,-63],[1669,-43],[1740,27],[1722,104],
      [1678,159],[1631,220]],
    [[733,12],[758,-47],[827,-68],[905,-41],[962,8]],
    [[1521,315],[1561,331],[1608,330],[1651,307]],
    [[1520,541],[1576,545],[1626,518],[1647,459],[1625,395],[1624,331],[1624,294]],
    [[1518,718],[1568,706],[1601,662],[1590,609],[1576,545]],
    [[1521,136],[1569,139],[1612,177],[1631,220],[1624,294]]
  ].map(points => curve(points));
  for (const path of exits) shade(path,.83,'#777482',.074,0,'road');
  for (const path of links) pave(path,.83,'#747078',.072,'road');
  const entry = curve([...approachRoad,[2650,1650],[2870,1687],[3120,1800],[3380,1950],[3690,2060]]);
  shade(entry,1.47,'#c0c8cf',.052,0,'sidewalk');
  shade(entry,1.17,'#777482',.073,0,'road');
  const roadSamples = entry.getSpacedPoints(420);
  for (const [x,z,,depth,angle] of approachHomes) {
    const [originX,originZ] = sitePoint(x,z);
    const frontage = depth/40;
    const door = new THREE.Vector3(originX+Math.sin(angle)*frontage,0,originZ+Math.cos(angle)*frontage);
    const nearest = roadSamples.reduce((best,point) =>
      point.distanceToSquared(door) < best.distanceToSquared(door) ? point : best);
    const driveway = new THREE.LineCurve3(door,nearest);
    piece(ribbon(driveway,.24),'#adacae',0,.065,0,1,1,1);
  }
  for (const point of [[1203,945],[1284,1012],[1369,1056],[1460,1126],[1507,1165]]) {
    lamp(...sitePoint(...point));
  }
  const footpath = curve([[108,168],[83,143],[79,103],[40,72],[11,45],[-50,36],[-103,5],
    [-126,-44],[-191,-62],[-226,-12],[-241,59]]);
  pave(footpath,.31,'#c0b8ac',.058);

  // The valley river continues through both sides of the scene.
  const river = curve([[-3000,1218],[-2560,1164],[-2120,1214],[-1700,1137],[-1350,1190],
    [-1050,1113],[-800,1141],[-610,1179],[-410,1148],[-211,1116],[-36,1159],
    [152,1207],[326,1176],[503,1222],[632,1212],[748,1163],[823,1098],[884,1039],
    [943,966],[996,916],[1040,887],[1103,863],[1170,860],[1232,848],[1278,830],[1328,844],
    [1392,869],[1471,862],[1552,823],[1639,799],[1740,830],[1831,872],[1968,924],
    [2121,970],[2290,1008],[2470,1059],[2670,1028],[2890,972],[3180,1060],[3480,1188],
    [3760,1224],[4070,1150],[4500,1200]]);
  shade(river,3.13,'#b1c0c9',.042);
  shade(river,2.52,'#486781',.064,0,'river');
  shade(river,.41,'#587991',.066,.33);
  shade(river,.095,'#86a2b2',.067,-.69);
  for (const [x,z,yaw] of [[1159,854,.33],[1070,876,.05]]) {
    at('#8d8990',x,.20,z,1.42,.39,2.91,yaw);
    at('#c4c1c0',x,.43,z,1.39,.11,2.92,yaw);
    for (const side of [-1,1]) {
      const [wx,wz] = sitePoint(x,z);
      const railX = wx+side*.61*Math.cos(yaw);
      const railZ = wz-side*.61*Math.sin(yaw);
      block('#77747c',railX,.60,railZ,.17,.34,2.94,yaw);
      block('#d3d8df',railX,.80,railZ,.22,.11,3.03,yaw);
    }
  }
  for (const [i,x] of [1208,1234,1262,1466].entries()) {
    const py = [854,845,835,861][i];
    for (let line=0;line<3;line++) {
      at(line===0?'#b59675':'#8d8586',x+line*3,.077,py+line*4,.33-line*.064,.008,.047,.16);
    }
  }
  for (const [x,z] of [[1116,816],[1191,907],[1229,812],[1475,814]]) lamp(...sitePoint(x,z));

  // The churchyard sits off the road, behind snow-capped brick walls.
  for (const [x,z,w,d] of [[1285,199,3.83,.11],[1248,172,.11,2.75],[1322,175,.11,2.42]]) {
    at('#795961',x,.27,z,w,.50,d);
    at('#d7d7df',x,.54,z,w+.04,.082,d+.04);
  }
  for (const [x,z] of [[1251,148],[1322,150],[1248,196],[1321,197]]) {
    at('#7d5a60',x,.34,z,.28,.65,.28);
    at('#d6d7df',x,.69,z,.34,.09,.34);
  }
  for (const [x,z] of [[1270,172],[1282,178],[1296,172],[1308,184],[1263,189],[1288,188]]) {
    at('#9a9ba4',x,.18,z,.205,.33,.095,.12);
  }
  lamp(...sitePoint(1235,187));
  lamp(...sitePoint(1332,193));

  function smallBuilding(px,py,w,d,h,angle,roofColor,windowColor) {
    const [x,z] = sitePoint(px,py);
    block('#625a66',x,h/2,z,w,h,d,angle);
    piece(gable,roofColor,x,h,z,w+.14,.62,d+.17,angle);
    const wx=x+Math.sin(angle)*(d/2+.035);
    const wz=z+Math.cos(angle)*(d/2+.035);
    for (const side of [-1,1]) {
      block(windowColor,wx+side*.27*w*Math.cos(angle),h*.57,wz-side*.27*w*Math.sin(angle),
        .25,.29,.052,angle,true);
    }
  }
  smallBuilding(-137,523,2.2,1.28,1.31,-.64,'#a1aab9','#e2a975');
  const cottages = [[-44,730,.42],[-166,796,-.1],[-299,829,.19],[1331,929,.1],
    [1408,974,-.2],[1512,917,.12],[1604,862,.3],[1668,238,-.15],[1732,245,-.09],
    [1363,-122,.25],[1476,-155,-.11],[1535,-105,.27]];
  cottages.forEach(([px,py,angle],variant) => {
    const [x,z] = sitePoint(px,py);
    house({x,z,angle,variant,width:1.67,depth:1.37,quiet:true});
  });
  lamp(...sitePoint(-116,489));

  // Irregular copses and drifts obscure the old rectangular boundary.
  const grove = [[-129,70],[-55,73],[-88,-24],[-144,-3],[-183,-65],[-42,-87],[30,-45],
    [83,-52],[121,-19],[186,-49],[244,-49],[291,-17],[-218,1],[-253,-59],[-282,61],
    [-338,-15],[-212,175],[-172,251],[-134,307],[-62,264],[-34,331]];
  grove.forEach(([x,z],i) => oak(x,z,1.12+(i*17%10)*.09));
  const forests = [
    [-252,365,270,197],[-260,639,260,214],[-51,896,298,147],
    [569,888,359,112],[902,1010,260,116],[1575,728,210,205],
    [1738,438,212,199],[1715,77,226,207],[1163,-157,360,168],
    [655,-181,371,175],[150,-151,310,154],
    [1225,1265,274,190],[1525,1342,301,214],[1780,1164,300,270],[2023,1312,342,256],
    [2222,1477,365,293],[-493,840,236,222],[1995,802,258,175],[2251,930,241,146],
    [-578,510,369,290],[-969,793,376,416],[-546,1322,500,348],[-71,1270,330,324],
    [232,1525,435,367],[587,1454,373,295],[931,1574,459,414],[1402,1693,366,298],
    [2169,1801,422,362],[2628,1632,415,301],[2881,1195,458,432],[2643,845,409,350],
    [2328,452,406,350],[2723,225,383,296],[2071,-83,416,353],[1750,-287,390,277],
    [1332,-440,378,331],[833,-490,436,296],[325,-469,440,340],[-279,-233,430,317],
    [-746,-160,410,331],[-1161,229,435,363]
  ];
  const greens = ['#425b66','#4f6871','#5a727b'];
  const drifts = ['#abbcc9','#becbd4','#8d9eae'];
  const cottageCenters = [...approachHomes,...cottages,[-137,523]].map(([x,z]) => sitePoint(x,z));
  const near = (x,z,positions,radius) => positions.some(([px,pz]) => (x-px)**2+(z-pz)**2 < radius**2);
  const sample = path => path.getSpacedPoints(Math.ceil(path.getLength()*2)).map(({x,z}) => [x,z]);
  const roadCenters = [...exits,...links,entry,footpath].flatMap(sample);
  const riverCenters = sample(river);
  const tracks = sample(curve(railPoints));
  const treeTint = new THREE.Color();
  function tone(hex,darkness) {
    return '#'+treeTint.set(hex).lerp(night,Math.round(darkness*6)/6).getHexString();
  }
  forests.forEach(([cx,cz,rx,rz],patch) => {
    const density = patch >= 19 ? 21 : patch >= 11 ? 20 : 11;
    for (let i=0;i<density;i++) {
      const a = i*2.39996+patch*.77;
      const r = Math.sqrt((i+.72)/density);
      const [x,z] = sitePoint(cx+rx*Math.cos(a)*r,cz+rz*Math.sin(a)*r);
      const size = .73+(i*11+patch*7)%15*.095;
      if (near(x,z,roadCenters,.86+size*.47) || near(x,z,riverCenters,1.69+size*.57) ||
          near(x,z,tracks,.56+size*.42) || near(x,z,cottageCenters,1.87+size*.3)) continue;
      const darkness = twilightAt(x,z);
      if (darkness >= .98) continue;
      piece(sphere,tone(drifts[(i+patch)%3],darkness),x,-.065,z,size*1.41,.245,size*.85);
      for (let tier=0;tier<3;tier++) {
        const width = size*(.76-tier*.153);
        const y = size*(.58+tier*.47);
        piece(cone,tone(greens[(i+patch)%3],darkness),x,y,z,width,size*1.15,width);
      }
    }
  });

  for (const [px,py] of [[-10,95],[-6,316],[95,-14],[399,-3],[940,-4],[1132,-9],
    [1529,96],[1528,395],[1491,791],[1348,791],[1186,789],[999,785],[822,793],[666,794],
    [460,789],[345,789],[233,788],[72,788],[-5,729],[-13,586]]) {
    const [x,z] = sitePoint(px,py);
    piece(cylinder,'#c4d0db',x,.028,z,.64,.04,1.22,-.35);
  }
}
