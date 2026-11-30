import * as THREE from './vendor/three.module.min.js';
import {approachHomes,approachRoad,sitePoint} from './town-layout.js?v=7';
import {curve,ribbon} from './town-streets.js?v=7';

const night = new THREE.Color('#151e32');
const snow = new THREE.Color('#e0e8ef');

// A continuous snowfield with an atmospheric falloff away from the original town.
function terrain() {
  const columns = 96;
  const rows = 88;
  const vertices = [];
  const colors = [];
  const faces = [];
  const tint = new THREE.Color();
  for (let row = 0; row <= rows; row++) {
    for (let col = 0; col <= columns; col++) {
      const x = (col/columns-.5)*288;
      const z = (row/rows-.5)*240;
      const nx = Math.abs(x)/(40+2.4*Math.sin(z*.18));
      const nz = Math.abs(z)/(21+1.8*Math.sin(x*.18));
      const distance = (nx**8+nz**8)**(1/8);
      const twilight = THREE.MathUtils.smoothstep(distance,.8,3.65);
      const variation = .97 + .017*Math.sin(x*.29+z*.33) + .012*Math.sin(x*.11-z*.41);
      tint.copy(snow).multiplyScalar(variation).lerp(night,twilight);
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

export function buildOutskirts({piece,block,lamp,oak,gable,cone,cylinder,sphere}) {
  piece(terrain(),'#ffffff',0,.006,0,1,1,1,0,true);

  const pave = (points,width,color,level,offset=0) => {
    piece(ribbon(curve(points),width,offset),color,0,level,0,1,1,1);
  };
  function at(color,px,y,py,w,h,d,yaw=0) {
    const [x,z] = sitePoint(px,py);
    block(color,x,y,z,w,h,d,yaw);
  }
  const ext = [
    [[8,178],[-75,175],[-153,153],[-210,113],[-241,59],[-322,15],[-401,5]],
    [[1220,4],[1211,-60],[1238,-114],[1305,-136],[1354,-168],[1451,-198]],
    [[1519,241],[1573,256],[1624,294],[1696,317],[1789,314],[1901,286],[2010,263]],

    [[1065,786],[1066,827],[1079,869],[1082,914],[1090,952],[1138,978],[1205,980]],
    [[8,664],[-65,685],[-135,687],[-182,733],[-221,822]],
    [[1478,9],[1501,-46],[1549,-68],[1602,-63],[1669,-43],[1740,27]],
    [[1521,315],[1561,331],[1608,330],[1651,307]],
    [[1520,541],[1576,545],[1626,518],[1647,459],[1625,395],[1624,331]],
    [[1518,718],[1568,706],[1601,662],[1590,609],[1576,545]],
    [[1521,136],[1569,139],[1612,177],[1631,220],[1624,294]]
  ];
  for (const path of ext) pave(path,.83,'#747078',.072);
  const entry = curve(approachRoad);
  piece(ribbon(entry,1.47),'#c1c9cd',0,.052,0,1,1,1);
  piece(ribbon(entry,1.17),'#747078',0,.073,0,1,1,1);
  const roadSamples = entry.getSpacedPoints(320);
  for (const [x,z,,depth,angle] of approachHomes) {
    const [originX,originZ] = sitePoint(x,z);
    const frontage = depth/40;
    const door = new THREE.Vector3(originX+Math.sin(angle)*frontage,0,originZ+Math.cos(angle)*frontage);
    const nearest = roadSamples.reduce((best,point) =>
      point.distanceToSquared(door) < best.distanceToSquared(door) ? point : best);
    const driveway = new THREE.LineCurve3(door,nearest);
    piece(ribbon(driveway,.24),'#adacae',0,.065,0,1,1,1);
  }
  for (const point of [[1187,952],[1279,1028],[1360,1056],[1445,1147],[1507,1165]]) {
    lamp(...sitePoint(...point));
  }
  pave([[108,168],[83,143],[79,103],[40,72],[11,45],[-50,36],[-103,5],[-126,-44],[-150,-104]],.31,'#c0b8ac',.058);

  // Narrow creek with a snowbank, a stone bridge and a few warm reflections.
  const creek = [[748,1163],[823,1098],[884,1039],[943,966],[996,916],[1040,887],[1103,863],[1170,860],[1232,848],
    [1278,830],[1328,844],[1392,869],[1471,862],[1552,823],[1639,799],[1740,810],[1831,788],[1968,757],[2121,791],[2290,831]];
  pave(creek,2.8,'#b1c0c9',.042);
  pave(creek,2.22,'#445f73',.064);
  pave(creek,.41,'#58768b',.066,.33);
  pave(creek,.095,'#7b93a1',.067,-.69);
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
  for (const [x,z] of [[1127,813],[1191,907],[1229,812],[1475,814]]) lamp(...sitePoint(x,z));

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
  for (const [x,z,yaw] of [[-44,730,.42],[-176,794,-.1],[-293,842,.19],[1331,929,.1],
    [1408,974,-.2],[1512,917,.12],[1592,837,.3],[1661,231,-.15],[1732,245,-.09],
    [1363,-122,.25],[1481,-162,-.11],[1553,-95,.27]]) {
    smallBuilding(x,z,1.67,1.37,1.2,yaw,'#8292a6','#a68c80');
  }
  lamp(...sitePoint(-119,481));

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
    [2222,1477,365,293],[-493,840,236,222],[1995,802,258,175],[2251,930,241,146]
  ];
  const greens = ['#425b66','#4f6871','#5a727b'];
  const drifts = ['#abbcc9','#becbd4','#8d9eae'];
  const hometownClearance = approachHomes.map(([x,z]) => sitePoint(x,z));
  const near = (x,z,positions,radius) => positions.some(([px,pz]) => (x-px)**2+(z-pz)**2 < radius**2);
  const roadCenters = roadSamples.map(point => [point.x,point.z]);
  forests.forEach(([cx,cz,rx,rz],patch) => {
    const density = patch >= 11 ? 20 : 11;
    for (let i=0;i<density;i++) {
      const a = i*2.39996+patch*.77;
      const r = Math.sqrt((i+.72)/density);
      const [x,z] = sitePoint(cx+rx*Math.cos(a)*r,cz+rz*Math.sin(a)*r);
      const size = .73+(i*11+patch*7)%15*.095;
      if (near(x,z,roadCenters,1.37+size*.4) || near(x,z,hometownClearance,2.1+size*.24)) continue;
      piece(sphere,drifts[(i+patch)%3],x,-.065,z,size*1.41,.245,size*.85);
      for (let tier=0;tier<3;tier++) {
        const width = size*(.76-tier*.153);
        const y = size*(.58+tier*.47);
        piece(cone,greens[(i+patch)%3],x,y,z,width,size*1.15,width);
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
