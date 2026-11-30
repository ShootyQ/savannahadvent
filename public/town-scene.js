import * as THREE from './vendor/three.module.min.js';
import {adventStops, places, sitePoint} from './town-layout.js?v=20';
import {buildOutskirts} from './town-outskirts.js?v=20';
import {createShopfront,storefronts} from './town-shops.js?v=19';
import {createTownTree,treeTopper,treeVarieties} from './town-trees.js?v=19';
import {createHouseBuilder} from './town-houses.js?v=19';
import {decorateSquare} from './town-holiday.js?v=19';
import {buildStreets} from './town-streets.js?v=20';

export function buildTown(scene, inspectBuilding) {
  const box = new THREE.BoxGeometry();
  const cone = new THREE.ConeGeometry(1, 1, 9);
  const cylinder = new THREE.CylinderGeometry(1,1,1,16);
  const sphere = new THREE.IcosahedronGeometry(1, 1);
  const treeCanopy = new THREE.IcosahedronGeometry(1, 0);
  const shape = new THREE.Shape().moveTo(-.5, 0).lineTo(0, 1).lineTo(.5, 0).lineTo(-.5, 0);
  const gable = new THREE.ExtrudeGeometry(shape, {depth: 1, bevelEnabled: false});
  gable.translate(0, 0, -.5);
  const bundles = new Map();
  const pickers = [];
  let lot;
  const anchor = new THREE.Object3D();
  const snow = '#e4ecf3';
  const slate = '#424852';
  const gold = '#f9be71';

  function piece(geometry, color, x, y, z, width, height, depth, yaw = 0, luminous = false) {
    const key = geometry.uuid + color + luminous;
    if (!bundles.has(key)) bundles.set(key, {geometry, color, luminous, matrices: []});
    const scale = lot?.scale ?? 1;
    anchor.position.set(lot ? lot.x+(x-lot.x)*scale : x, y, lot ? lot.z+(z-lot.z)*scale : z);
    anchor.rotation.set(0, yaw, 0);
    anchor.scale.set(width*scale, height, depth*scale);
    anchor.updateMatrix();
    if (inspectBuilding && lot) inspectBuilding(lot.name,geometry,anchor.matrix);
    bundles.get(key).matrices.push(anchor.matrix.clone());
  }
  const block = (...args) => piece(box, ...args);
  function light(x, y, z, size, color = gold) {
    piece(sphere, color, x,y,z,size,size,size,0,true);
  }
  function christmasTree(x,z,scale) {
    const ornaments = ['#da4258','#eabe59','#d47083','#71c7a5','#a8caff'];
    const lights = ['#fff0b1','#ffe09a','#ffb297','#e0f5c1'];
    block('#65504a',x,.38*scale,z,.34*scale,.76*scale,.34*scale);
    for (let tier=0;tier<5;tier++) {
      const radius=(1.14-tier*.165)*scale;
      const y=(1.02+tier*.49)*scale;
      piece(cone,tier%2 ? '#1e4a3f' : '#24594b',x,y,z,radius,scale*1.28,radius);
      piece(cone,'#9cbdb0',x,y+scale*.21,z,radius*.61,scale*.81,radius*.61);
      const segments = 24;
      const course = Array.from({length:segments},(_,i) => {
        const theta=i/segments*Math.PI*2;
        return new THREE.Vector3(
          Math.cos(theta)*radius*.83,
          -scale*(.28+.064*Math.sin(theta*3+tier)),
          Math.sin(theta)*radius*.83
        );
      });
      const garland = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(course,true),48,scale*.022,5,true);
      piece(garland,'#e9ad53',x,y,z,1,1,1,0,true);
      const count = 12-tier;
      for (let i=0;i<count;i++) {
        const theta=i/count*Math.PI*2+tier*.72;
        const dx=Math.cos(theta), dz=Math.sin(theta);
        const ox=x+dx*radius*.74;
        const oz=z+dz*radius*.74;
        const oy=y+scale*(-.087+.088*Math.cos(i*2.4+tier));
        const size=scale*(.104-tier*.010+(i%3)*.009);
        piece(sphere,ornaments[(i+tier*2)%ornaments.length],ox,oy,oz,size,size*1.09,size,0,true);
        piece(cylinder,'#ffd68a',ox,oy+size*1.04,oz,size*.31,size*.30,size*.31,0,true);
        light(ox+dx*size*.73,oy+size*.43,oz+dz*size*.73,size*.25,'#fff1b5');
      }
      for (let i=0;i<segments;i++) {
        const a=i/segments*Math.PI*2;
        const p=course[i];
        const r=radius*.056;
        light(x+p.x+Math.cos(a)*r,y+p.y-scale*.012,z+p.z+Math.sin(a)*r,scale*.051,lights[(i+tier)%lights.length]);
      }
    }
    const topper=treeTopper();
    piece(topper,'#ffd181',x,3.50*scale,z,.304*scale,.304*scale,.34*scale,.39,true);
    piece(topper,'#fff3bb',x,3.50*scale,z+.07,.195*scale,.195*scale,.27*scale,.39,true);
    const glow=new THREE.PointLight('#ffbf6d',29,13,2);
    glow.position.set(x,2.5*scale,z);
    scene.add(glow);
  }
  function lamp(x,z) {
    block('#323339',x,.14,z,.39,.23,.39);
    piece(cylinder,'#393541',x,.99,z,.065,1.85,.065);
    piece(cylinder,'#49404a',x,.31,z,.11,.48,.11);
    piece(cylinder,'#393541',x,1.81,z,.19,.09,.19);
    block('#ffd289',x,1.98,z,.25,.29,.25,0,true);
    for (const dx of [-.13,.13]) {
      for (const dz of [-.13,.13]) block('#51424a',x+dx,1.98,z+dz,.038,.31,.038);
    }
    piece(cone,'#48404a',x,2.19,z,.24,.19,.24);
    light(x,2.3,z,.052,'#edc08b');
    if (Math.abs(x)<9 && Math.abs(z)<5) {
      for (let i=0;i<8;i++) {
        const turn=i*1.91;
        piece(treeCanopy,'#3d6250',x+Math.cos(turn)*.095,1.02+i*.076,z+Math.sin(turn)*.095,.11,.066,.11);
      }
      block('#a34452',x,.99,z+.13,.30,.17,.10);
      light(x,1.23,z+.14,.066,'#ffe2a7');
      const glow = new THREE.PointLight('#ffb369',13,4.1,2);
      glow.position.set(x,1.87,z);
      scene.add(glow);
    }
  }

  buildStreets(piece,block,lamp);

  const [treeX,treeZ] = sitePoint(732,397);
  piece(cylinder,'#9b9892',treeX,.065,treeZ,2.04,.1,2.04);
  piece(cylinder,'#ded1bd',treeX,.145,treeZ,1.91,.11,1.91);
  christmasTree(treeX,treeZ,2.61);
  decorateSquare({piece,block,canopy:treeCanopy});

  function oak(px,py,scale) {
    const [x,z] = sitePoint(px,py);
    piece(cylinder,'#6b5953',x,.68*scale,z,.13*scale,1.33*scale,.12*scale);
    for (const [dx,dy,dz,m] of [[0,1.67,0,.77],[-.52,1.36,-.08,.54],[.46,1.46,.14,.6],[.13,1.39,-.48,.53]]) {
      piece(treeCanopy,'#718b88',x+dx*scale,dy*scale,z+dz*scale,m*scale,.68*m*scale,m*scale);
      piece(treeCanopy,'#ccd9df',x+dx*scale,(dy+.24)*scale,z+dz*scale,.82*m*scale,.5*m*scale,.79*m*scale);
    }
  }
  const house = createHouseBuilder({piece,block,gable,sphere:treeCanopy,cone});
  buildOutskirts({piece,block,lamp,oak,gable,cone,cylinder,sphere:treeCanopy,house});
  const treePlots = [
    [492,373],[535,357],[564,320],[603,344],[647,341],[750,330],[807,343],[862,361],
    [924,364],[957,377],[932,404],[960,473],[905,478],[874,455],[862,492],[761,495],
    [648,475],[626,497],[555,465],[501,470],[476,441],[537,493],
    [212,651],[270,688],[304,661],[326,699],
    [40,38],[133,40],[153,92],[233,37],[294,37],[319,105],[400,37],[400,96],[454,47],
    [514,88],[581,45],[665,82],[727,41],[801,35],[828,106],[894,91],[984,48],[1021,89],
    [1093,61],[1134,88],[1254,30],[1342,30],[1447,66],[1494,43],
    [30,227],[43,281],[39,340],[31,400],[43,491],[31,555],[39,606],
    [157,268],[142,321],[139,379],[142,492],[142,557],[160,606],
    [285,248],[265,328],[286,402],[278,505],[324,559],
    [1200,285],[1211,354],[1202,424],[1176,497],[1155,561],[1296,547],[1364,465],
    [1453,389],[1491,444],[1456,500],[1510,572],[1496,680],[1478,744],
    [1273,719],[1304,627],[1185,659],[1189,744],[1086,755],[1021,752],
    [860,748],[804,758],[747,731],[663,748],[532,725],[467,757],[329,759],[57,719]
  ];
  const plant = createTownTree({piece,cone,cylinder,canopy:treeCanopy});
  treePlots.forEach(([px,py],i) => {
    const [x,z] = sitePoint(px,py);
    const park = i<26;
    const kind = treeVarieties[(i+Math.floor(i/treeVarieties.length)*3)%treeVarieties.length];
    plant(x,z,(park ? .78 : .65)+(i*17%10)*.048,kind,i,park);
  });
  const streetTrees = [[67,114],[169,120],[340,117],[532,104],[813,71],[1069,104],
    [1284,212],[1480,196],[37,756],[167,758],[375,704],[577,760],[961,755],[1164,607],
    [1439,665],[1480,755],[1456,336],[308,597],[418,547],[903,550],[987,652]];
  streetTrees.forEach(([px,py],i) => {
    const [x,z] = sitePoint(px,py);
    plant(x,z,.70+(i%4)*.045,['spruce','cypress','holly'][i%3],i+treePlots.length,i>15);
  });
  for (const [px,py] of [[673,385],[798,389],[770,447],[686,445],[246,698],[287,665]]) {
    const [x,z] = sitePoint(px,py);
    block('#765951',x,.35,z,.96,.14,.33);
    for (const side of [-1,1]) block('#444045',x+side*.31,.19,z,.12,.28,.32);
  }

  const pickMaterial = new THREE.MeshBasicMaterial();
  function pick(index, height) {
    const {name,x,z,width,depth,angle,scale} = places[index];
    const hit = new THREE.Mesh(box,pickMaterial);
    hit.position.set(x,height/2,z);
    hit.scale.set((width+.17)*scale,height,(depth+.17)*scale);
    hit.rotation.y = angle;
    hit.updateMatrixWorld();
    hit.userData = {name,index,x,z,height};
    pickers.push(hit);
  }

  const dressShop = createShopfront({piece,block,sphere:treeCanopy,cone,cylinder});
  function building(index) {
    const {color,x,z,width,depth,angle:face} = places[index];
    const [,accent,trim,height,roof,roofStyle] = storefronts[index];
    const wall = roofStyle==='glass' ? '#6f9793' : color;
    const finish = () => dressShop({index,x,z,width,depth,angle:face});
    const transform = (u,v) => [x + Math.cos(face)*u + Math.sin(face)*v, z - Math.sin(face)*u + Math.cos(face)*v];
    function detail(color, u, y, v, w, h, d, glowing = false) {
      const [px,pz] = transform(u,v);
      block(color,px,y,pz,w,h,d,face,glowing);
    }
    if (roofStyle === 'hotel') {
      detail('#b9aeaa',0,.135,0,width+.74,.2,depth+.72);
      const wing = 1.06;
      const hotelHeight = height;
      for (const side of [-1,1]) {
        const u = side*(width/2-wing/2);
        const v = side*(depth/2-wing/2);
        for (const [px,pz,w,d] of [[u,0,wing,depth],[0,v,width-2*wing,wing]]) {
          detail(wall,px,hotelHeight/2+.21,pz,w,hotelHeight,d);
          detail('#d5c0a9',px,hotelHeight+.1,pz,w+.09,.12,d+.09);
          detail(snow,px,hotelHeight+.32,pz,w+.15,.17,d+.12);
        }
        for (let bay=-2;bay<=2;bay++) {
          for (const y of [1.1,2.14,3.24]) {
            detail('#f5bc81',side*(width/2+.02),y,bay*.98,.05,.52,.42,true);
          }
        }
      }
      for (const z of [-1.45,-.48,.51,1.46]) detail('#7b9791',0,.35,z,.75,.43,.53);
      detail('#9d735c',0,1.83,depth/2+.29,1.66,.16,.72);
      for (const side of [-1,1]) detail('#e0c9a6',side*.66,1,depth/2+.49,.13,1.6,.13);
      finish();
      pick(index,hotelHeight+.45);
      return;
    }

    if (roofStyle === 'shelter') {
      detail('#b5aca4',0,.17,0,width+.28,.27,depth+.58);
      detail('#824b45',0,height+.12,0,width+.3,.27,depth+.46);
      detail(snow,0,height+.27,0,width+.39,.11,depth+.49);
      for (let post=-2;post<=2;post++) {
        for (const v of [-.39,.39]) detail('#5d4a47',post*.91,.89,v,.105,1.27,.105);
      }
      detail('#fdcb7d',0,height-.02,0,width*.75,.08,.16,true);
      finish();
      pick(index,height+.7);
      return;
    }
    detail('#aaa6a8',0,.134,0,width+.85,.185,depth+.88);
    detail('#dedbdb',0,.228,0,width+.68,.065,depth+.68);
    detail(wall,0,height/2+.19,0,width,height,depth);
    detail(trim,0,.32,0,width+.12,.12,depth+.1);
    detail(trim,0,height+.11,0,width+.16,.15,depth+.16);
    detail('#4c464b',0,1.46,0,width+.12,.08,depth+.1);
    // End-wall brick courses, corner trim and a small cornice.
    for (const side of [-1,1]) {
      for (let course=0;course<5;course++) {
        detail('#d0b4a0',side*(width/2+.018),.48+course*.36,-depth/2+.15,.041,.042,.27);
        detail('#d0b4a0',side*(width/2+.018),.48+course*.36,depth/2-.15,.041,.042,.27);
      }
    }
    detail(trim,0,height-.06,0,width+.23,.07,depth+.22);
    detail('#a68f7d',0,height+.17,0,width+.27,.06,depth+.25);
    if (roofStyle === 'parapet' || roofStyle === 'stepped') {
      detail(slate,0,height+.23,0,width+.24,.27,depth+.24);
      detail(snow,0,height+.40,0,width+.29,.105,depth+.29);
      detail(accent,0,height+.55,depth/2-.06,width+.13,.30,.22);
      detail(snow,0,height+.71,depth/2-.06,width+.16,.075,.28);
      if (roofStyle === 'stepped') {
        const tiers = index===6 ? 3 : 2;
        for (let tier=0;tier<tiers;tier++) {
          const span=width*(.76-tier*.19);
          detail(accent,0,height+.83+tier*.20,depth/2-.06,span,.23,.28);
          detail(trim,0,height+.94+tier*.20,depth/2-.055,span+.052,.048,.33);
        }
      }
    } else if (roofStyle === 'glass') {
      piece(gable,'#779994',x,height+.16,z,width+.08,roof,depth+.12,face);
      for (const bar of [-.39,-.13,.13,.39]) {
        const [px,pz] = transform(0,depth*bar);
        piece(gable,'#d4ddd5',px,height+.18,pz,width+.12,roof*1.03,.067,face);
      }
      detail('#e0e8e6',0,height+roof+.19,0,.085,.084,depth+.18);
      for (const side of [-1,1]) {
        for (const bay of [-.34,0,.34]) {
          detail(trim,side*(width/2+.022),height*.56,bay*depth,.068,height*.87,.067);
        }
      }
    } else {
      piece(gable,slate,x,height+.18,z,width+.22,roof,depth+.23,face);
      piece(gable,snow,x,height+.32,z,width+.28,roof*.96,depth+.29,face);
      detail('#885a50',width*.29,height+roof*.61,-depth*.24,.31,.92,.38);
      detail(snow,width*.29,height+roof*.61+.48,-depth*.24,.41,.08,.45);
    }
    const front = depth/2;
    detail(trim,0,.81,front,.93,1.35,.12);
    detail(accent,0,.8,front+.075,.71,1.14,.055);
    detail('#f7c17c',0,1.02,front+.12,.37,.39,.038,true);
    detail('#c99d64',.24,.7,front+.13,.065,.065,.065);
    detail('#d0d9e0',0,.21,front+.4,1.04,.13,.6);
    const display = Math.min(width*.32,.85);
    for (const side of [-1,1]) {
      const u = side*width*.28;
      detail(trim,u,.99,front,display+.04,1.02,.15);
      detail(index % 2 ? '#ffcc82' : '#f2a656',u,1.02,front+.09,display*.84,.78,.05,true);
      detail(accent,u,1.01,front+.13,.045,.83,.04);
      detail(accent,u,1.01,front+.13,display*.9,.055,.04);
      detail(snow,u,.51,front+.12,display+.04,.08,.24);
      detail(trim,u,height-.5,front,display*.8,.83,.12);
      detail('#edb26d',u,height-.5,front+.08,display*.64,.63,.05,true);
      detail(accent,u,height-.5,front+.11,.046,.66,.045);
      detail('#584d4d',u,height-.95,front+.08,display*.92,.11,.25);
      const bx = side*(width/2+.025);
      for (const v of [-.88,.84]) detail('#d69460',bx,height-.53,v,.08,.7,.58,true);
      if (width > 2.5 && [1,5,12,21].includes(index)) {
        detail('#2c3440',u,height-.93,front+.26,.97,.08,.49);
        for (let rail = -2; rail <= 2; rail++) detail('#29313b',u+rail*.17,height-.77,front+.48,.055,.33,.065);
        detail('#29313b',u,height-.58,front+.49,.95,.06,.09);
      }
    }
    finish();
    pick(index,height+(roofStyle==='stepped' ? 1.5 : roof+.27));
  }

  let houseVariant = 0;
  function neighborhoodBuilding(index) {
    const {x,z,width,depth,angle,type,color} = places[index];
    const rowhouse = type === 'rowhouse';
    if (rowhouse || type === 'home') {
      if (rowhouse) {
        const front = depth/2;
        const offset = front+.56;
        block('#b4c2b8',x-Math.sin(angle)*offset,.064,z-Math.cos(angle)*offset,width*.85,.07,.98,angle);
      }
      pick(index,house({x,z,width,depth,angle,variant:houseVariant++}));
      return;
    }
    const civic = type === 'church' || type === 'library';
    const height = civic ? 2.5 : 1.21+(index%4)*.18;
    const roof = civic ? .98 : .48+(index%4)*.1;
    const lip = .19;
    const cosine = Math.cos(angle);
    const sine = Math.sin(angle);
    function detail(material,u,y,v,w,h,d,lit=false) {
      block(material,x+cosine*u+sine*v,y,z-sine*u+cosine*v,w,h,d,angle,lit);
    }
    detail('#c6c4c4',0,.075,0,width+.17,.1,depth+.19);
    detail(color,0,height/2+.12,0,width,height,depth);
    if (type === 'shop') {
      detail('#cac1b6',0,height+.15,0,width+lip,.13,depth+.09);
      detail(snow,0,height+.24,0,width+lip,.09,depth+.095);
    } else {
      piece(gable,'#575463',x,height+.12,z,width+lip,roof,depth+.16,angle);
      piece(gable,snow,x,height+.22,z,width+lip+.035,roof*.95,depth+.18,angle);
    }
    const upperWindow = civic;
    const front = depth/2;
    detail('#57434b',0,.46,front+.034,.34,.68,.061);
    detail('#a69a91',0,.148,front+.155,.43,.1,.26);
    for (const side of [-1,1]) {
      const windowX = side*width*.28;
      detail('#b98e71',windowX,.84,front+.025,.32,.38,.067);
      detail(index%4 ? '#efbd87' : '#78768a',windowX,.84,front+.068,.22,.27,.032,index%4 !== 0);
      detail('#d9b48a',side*(width/2+.014),height*.64,0,.053,.29,.31,true);
      if (upperWindow) detail('#eac191',windowX,height-.27,front+.029,.22,.29,.043,true);
    }
    if (type === 'church') {
      detail('#757583',0,height*.84,depth*.37,.91,height*1.39,.83);
      piece(cone,'#474b65',x+sine*depth*.37,4.12,z+cosine*depth*.37,.69,2.35,.65,angle);
      detail('#f1c58e',0,2.96,depth*.37+.43,.21,.39,.045,true);
      pick(index,5.31);
    } else {
      if (type === 'library') {
        detail('#b9aaa2',0,.29,front+.42,1.43,.26,.63);
        detail('#c4ac96',0,1.28,front+.42,1.3,.11,.65);
        for (const side of [-1,1]) detail('#d2c1ac',side*.53,.82,front+.6,.14,.93,.14);
      }
      pick(index,height+roof+.22);
    }
  }

  places.forEach((place,index) => {
    lot = place;
    if (index < adventStops) building(index);
    else neighborhoodBuilding(index);
  });
  lot = undefined;
  for (const {geometry,color,luminous,matrices} of bundles.values()) {
    const vertexColors = geometry.hasAttribute('color');
    const material = luminous ? new THREE.MeshBasicMaterial({color,vertexColors,toneMapped:!vertexColors}) :
      new THREE.MeshStandardMaterial({color,vertexColors,roughness:.89});
    const mesh = new THREE.InstancedMesh(geometry,material,matrices.length);
    matrices.forEach((matrix,i) => mesh.setMatrixAt(i,matrix));
    scene.add(mesh);
  }
  return pickers;
}
