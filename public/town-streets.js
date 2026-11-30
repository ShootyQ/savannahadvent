import * as THREE from './vendor/three.module.min.js';
import {sitePoint} from './town-layout.js?v=20';

const loop = [[450,328],[503,297],[637,283],[792,289],[937,307],[981,323],[1005,371],
  [1012,434],[997,510],[909,521],[769,524],[627,515],[508,521],[451,526],[429,477],[430,406]];
const loopWidth = 1.67;
const streets = [
  {points:loop, closed:true, width:loopWidth},
  {points:[[451,327],[426,265],[418,203],[433,153],[474,134],[547,145],[616,152],[692,147],[762,155],[852,148],[942,148],[1038,155],[1100,143],[1174,110],[1217,74],[1220,4]],width:1.13},
  {points:[[452,326],[425,286],[391,244],[403,179],[365,154],[300,181],[238,217],[195,216],[146,195],[104,173],[53,176],[8,178]],width:1.11},
  {points:[[237,217],[231,289],[231,385],[238,475],[247,560],[264,600],[221,629],[162,634],[95,650],[8,664]],width:1.08},
  {points:[[451,522],[409,574],[383,617],[395,675],[459,729],[506,776]],width:1.21},
  {points:[[258,606],[319,621],[383,617]],width:.95},
  {points:[[162,634],[173,710],[255,743],[326,720],[375,686],[381,620]],width:.78},
  {points:[[506,776],[592,775],[663,761],[707,726],[739,662],[748,642],[746,624]],width:.93},
  {points:[[746,624],[734,599],[728,575],[730,548],[731,522]],width:.69},
  {points:[[708,728],[786,734],[855,700],[945,683],[1034,669]],width:.79},
  {points:[[991,513],[1028,557],[1056,623],[1033,669],[1057,729],[1065,786]],width:1.32},
  {points:[[988,332],[1039,259],[1077,176],[1125,131]],width:1.43},
  {points:[[1519,241],[1428,231],[1365,241],[1295,276],[1265,330],[1261,401],[1240,467],[1230,535],[1263,580],[1326,591],[1378,604],[1458,584],[1520,541]],width:1.17},
  {points:[[1262,332],[1344,334],[1400,320],[1463,322],[1521,315]],width:.79},
  {points:[[1260,581],[1218,633],[1161,681],[1129,729],[1128,785]],width:.81},
  {points:[[1327,592],[1302,662],[1337,721],[1413,747],[1518,718]],width:.72},
  {points:[[111,173],[145,115],[215,88],[292,69],[351,26],[400,26],[441,55],[459,103],[479,134]],width:.73},
  {points:[[612,151],[655,120],[698,49],[733,12]],width:.69},
  {points:[[892,149],[928,119],[944,48],[962,8]],width:.66},
  {points:[[1211,93],[1252,57],[1327,51],[1388,84],[1451,112],[1521,136]],width:.72},
  {points:[[1416,111],[1451,56],[1478,9]],width:.66}
];

export const railPoints = [[-1335,995],[-1130,977],[-955,919],[-795,916],[-654,892],[-500,758],[-366,677],[-248,562],[-156,493],[-70,453],[8,445],[137,445],[237,445],[278,470],[307,552],[357,599],[429,618],
  [636,621],[924,622],[1084,615],[1170,573],[1244,543],[1341,523],[1423,501],[1527,497],[1646,511],[1755,565],[1842,642],[1950,725],[2088,796],[2240,829],[2392,890],[2530,913],[2703,886],[2931,854],[3270,884]];

const parkPaths = [
  {points:[[453,389],[507,420],[582,427],[666,411],[732,397],[829,403],[914,435],[990,411]],connections:['crosswalk','crosswalk']},
  {points:[[550,512],[596,463],[582,427],[604,374],[682,330],[737,308]],connections:['crosswalk','crosswalk']},
  {points:[[706,517],[722,467],[732,397],[712,352],[689,324]],connections:['sidewalk','sidewalk']},
  {points:[[823,519],[841,468],[813,435],[732,397],[790,355],[914,322]],connections:['crosswalk','sidewalk']},
  {points:[[954,515],[957,479],[914,435],[829,403]],connections:['sidewalk',null]}
];

function parkJunction(road,point,sidewalkInset) {
  const [x,z] = sitePoint(...point);
  const target = new THREE.Vector3(x,0,z);
  let parameter = 0;
  let best = Infinity;
  for (let i=0;i<800;i++) {
    const t = i/800;
    const distance = road.getPointAt(t).distanceToSquared(target);
    if (distance < best) {
      parameter = t;
      best = distance;
    }
  }
  const center = road.getPointAt(parameter);
  const tangent = road.getTangentAt(parameter);
  // The road travels clockwise in plan, so this normal points toward the park.
  const inward = new THREE.Vector3(-tangent.z,0,tangent.x);
  const sidewalk = center.clone().addScaledVector(inward,loopWidth/2+sidewalkInset);
  return {center,tangent,inward,sidewalk};
}

export function curve(points, closed = false) {
  return new THREE.CatmullRomCurve3(points.map(([px,py]) => {
    const [x,z] = sitePoint(px,py);
    return new THREE.Vector3(x,0,z);
  }),closed,'catmullrom',.38);
}
export function ribbon(path,width,offset=0) {
  const count = Math.ceil(path.getLength()*4);
  const vertices = [];
  const indices = [];
  for (let i=0;i<=count;i++) {
    const t = i/count;
    const p = path.getPointAt(t);
    const tangent = path.getTangentAt(t);
    const nx = -tangent.z;
    const nz = tangent.x;
    for (const edge of [-width/2,width/2]) vertices.push(p.x+nx*(offset+edge),0,p.z+nz*(offset+edge));
    if (i) {
      const vertex = 2*i;
      indices.push(vertex-2,vertex-1,vertex,vertex-1,vertex+1,vertex);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
function groundShape(points) {
  const shape = new THREE.Shape();
  points.forEach(({x,z},i) => i ? shape.lineTo(x,-z) : shape.moveTo(x,-z));
  shape.closePath();
  return new THREE.ShapeGeometry(shape).rotateX(-Math.PI/2);
}

export function buildStreets(piece,block,lamp) {
  const add = (geometry,color,elevation,surface) => {
    if (surface) geometry.userData.surface = surface;
    piece(geometry,color,0,elevation,0,1,1,1);
  };
  const lawn = curve([[467,377],[514,324],[657,306],[806,312],[950,332],[993,417],[970,496],
    [845,497],[675,499],[514,496],[454,476]],true);
  add(groundShape(lawn.getPoints(72)),'#b6c6bc',.029);
  const pocket = curve([[177,650],[225,626],[288,632],[353,663],[341,710],[262,730],[194,709]],true);
  add(groundShape(pocket.getPoints(40)),'#aebfb6',.031);
  for (const {points,width,closed} of streets) {
    const path = curve(points,closed);
    add(ribbon(path,width+.52),'#cbcbca',.056,'sidewalk');
    add(ribbon(path,width),'#6d6771',.071,'road');
  }
  const parkRoad = curve(loop,true);
  for (const {points,connections} of parkPaths) {
    const path = curve(points);
    for (const end of [0,1]) {
      const index = end ? path.points.length-1 : 0;
      const connection = connections[end];
      if (!connection) continue;
      // Keep the ends at the inner curb. The zebra stripes carry the route across.
      const {center,tangent,inward,sidewalk} = parkJunction(parkRoad,points[index],.13);
      path.points[index] = sidewalk;
      if (connection !== 'crosswalk') continue;
      for (let stripe=-2;stripe<=2;stripe++) {
        const p = center.clone().addScaledVector(tangent,stripe*.12);
        block('#e1dfd7',p.x,.078,p.z,.067,.012,loopWidth-.15,
          Math.atan2(inward.x,inward.z));
      }
    }
    add(ribbon(path,.36),'#e5d5bf',.08);
  }
  add(ribbon(curve([[191,671],[232,650],[283,650],[324,677],[302,708],[249,712],[206,696]],true),
    .32),'#decfbc',.082);

  const rail = curve(railPoints);
  add(ribbon(rail,.76),'#b8a9a6',.088,'rail');
  for (const side of [-1,1]) add(ribbon(rail,.047,side*.26),'#6a4448',.119);
  const ties = Math.floor(rail.getLength()*2.5);
  for (let i=0;i<=ties;i++) {
    const t=i/ties;
    const p=rail.getPointAt(t);
    const axis=rail.getTangentAt(t);
    block('#776363',p.x,.099,p.z,.65,.027,.079,Math.atan2(-axis.x,-axis.z));
  }
  for (const [px,py,angle,width] of [[237,445,0,1.07],[384,615,.48,1.15],[746,621,-.35,.77],
    [1055,616,.19,1.28],[1233,550,.52,1.12]]) {
    const [x,z] = sitePoint(px,py);
    block('#90878a',x,.113,z,width,.008,.94,angle);
  }
  const [x,z] = sitePoint(578,621);
  block('#612e38',x,.48,z,3.38,.55,.65);
  block('#98414d',x,1.02,z,3.25,.62,.66);
  block('#e4e9ec',x,1.41,z,3.47,.17,.77);
  for (const side of [-1,1]) {
    block('#e6bb89',x,.59,z+side*.34,3.2,.058,.035);
    for (let pane=-3;pane<=3;pane++) {
      block('#ffcc87',x+pane*.42,1.04,z+side*.345,.31,.36,.027,0,true);
    }
  }

  for (const raw of [[480,341],[593,309],[817,315],[949,337],[987,453],[954,496],[818,500],
    [646,492],[508,497],[451,445],[422,331],[363,234],[262,226],[236,582],[410,602],
    [593,606],[904,637],[1067,596],[1212,514],[1262,288],[1410,251],[1208,111],
    [991,134],[618,130],[178,650],[443,676],[1120,711]]) {
    lamp(...sitePoint(...raw));
  }
}
