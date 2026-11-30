import * as THREE from './vendor/three.module.min.js';
import {adventStops, places, sitePoint, townWidth, townDepth} from './town-layout.js?v=7';
import {buildOutskirts} from './town-outskirts.js?v=8';
import {buildStreets} from './town-streets.js?v=8';

export function buildTown(scene) {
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
  const anchor = new THREE.Object3D();
  const snow = '#e4ecf3';
  const slate = '#424852';
  const gold = '#f9be71';

  function piece(geometry, color, x, y, z, width, height, depth, yaw = 0, luminous = false) {
    const key = geometry.uuid + color + luminous;
    if (!bundles.has(key)) bundles.set(key, {geometry, color, luminous, matrices: []});
    anchor.position.set(x, y, z);
    anchor.rotation.set(0, yaw, 0);
    anchor.scale.set(width, height, depth);
    anchor.updateMatrix();
    bundles.get(key).matrices.push(anchor.matrix.clone());
  }
  const block = (...args) => piece(box, ...args);
  function light(x, y, z, size, color = gold) {
    piece(sphere, color, x,y,z,size,size,size,0,true);
  }
  function pine(x, z, scale = 1, festive = false) {
    block('#65504a', x,.35*scale,z,.32*scale,.7*scale,.32*scale);
    for (let tier = 0; tier < 4; tier++) {
      const radius = scale * (1.07 - tier * .2);
      const y = scale * (.98 + tier * .53);
      piece(cone, tier % 2 ? '#264747' : '#294f49',x,y,z,radius,scale*1.32,radius);
      piece(cone, snow,x,y+scale*.22,z,radius*.72,scale*1.07,radius*.72);
      if (festive) {
        for (let bulb = 0; bulb < 12; bulb++) {
          const angle = bulb * Math.PI / 6 + tier * 2;
          light(x + Math.cos(angle)*radius*.77,y-.2*scale,z + Math.sin(angle)*radius*.77,.065*scale,bulb % 3 ? gold : '#ed7e75');
        }
      }
    }
    if (festive) {
      light(x,3.53*scale,z,.18*scale,'#ffe5a3');
      const star = new THREE.PointLight('#ffae58', 22, 12, 2);
      star.position.set(x,2.1*scale,z);
      scene.add(star);
    }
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
      const glow = new THREE.PointLight('#ffb369',13,4.1,2);
      glow.position.set(x,1.87,z);
      scene.add(glow);
    }
  }

  buildStreets(piece,block,lamp);

  const [treeX,treeZ] = sitePoint(732,397);
  piece(cylinder,'#9b9892',treeX,.065,treeZ,2.04,.1,2.04);
  piece(cylinder,'#ded1bd',treeX,.145,treeZ,1.91,.11,1.91);
  pine(treeX,treeZ,2.22,true);

  function oak(px,py,scale) {
    const [x,z] = sitePoint(px,py);
    piece(cylinder,'#6b5953',x,.68*scale,z,.13*scale,1.33*scale,.12*scale);
    for (const [dx,dy,dz,m] of [[0,1.67,0,.77],[-.52,1.36,-.08,.54],[.46,1.46,.14,.6],[.13,1.39,-.48,.53]]) {
      piece(treeCanopy,'#718b88',x+dx*scale,dy*scale,z+dz*scale,m*scale,.68*m*scale,m*scale);
      piece(treeCanopy,'#ccd9df',x+dx*scale,(dy+.24)*scale,z+dz*scale,.82*m*scale,.5*m*scale,.79*m*scale);
    }
  }
  buildOutskirts({piece,block,lamp,oak,gable,cone,cylinder,sphere:treeCanopy});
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
  treePlots.forEach(([x,z],i) => oak(x,z,.61+(i*17%10)*.067));
  for (const [px,py] of [[67,114],[169,120],[340,117],[532,104],[813,71],[1069,104],
    [1284,212],[1480,196],[37,756],[167,758],[375,704],[577,760],[961,755],[1164,607],
    [1439,665],[1480,755],[1456,336],[308,597],[418,547],[903,550],[987,652]]) {
    pine(...sitePoint(px,py),.71);
  }
  for (const [px,py] of [[673,385],[798,389],[770,447],[686,445],[246,698],[287,665]]) {
    const [x,z] = sitePoint(px,py);
    block('#765951',x,.35,z,.96,.14,.33);
    for (const side of [-1,1]) block('#444045',x+side*.31,.19,z,.12,.28,.32);
  }

  const pickMaterial = new THREE.MeshBasicMaterial();
  function pick(index, height) {
    const {name,x,z,width,depth,angle} = places[index];
    const hit = new THREE.Mesh(box,pickMaterial);
    hit.position.set(x,height/2,z);
    hit.scale.set(width+.17,height,depth+.17);
    hit.rotation.y = angle;
    hit.updateMatrixWorld();
    hit.userData = {name,index,x,z,height};
    pickers.push(hit);
  }

  function building(index) {
    const {color:wall,x,z,width,depth,angle:face} = places[index];
    const height = index === 19 ? 1.47 : index === 3 ? 1.9 : 2.48+(index*13%8)*.22;
    const roof = index === 23 ? 1.41 : .62+(index%5)*.17;
    const palette = ['#923f49','#376863','#976b45','#5d596f'];
    const accent = palette[index % palette.length];
    const trim = index % 3 ? '#d6c0a3' : '#e1d6c5';
    const transform = (u,v) => [x + Math.cos(face)*u + Math.sin(face)*v, z - Math.sin(face)*u + Math.cos(face)*v];
    function detail(color, u, y, v, w, h, d, glowing = false) {
      const [px,pz] = transform(u,v);
      block(color,px,y,pz,w,h,d,face,glowing);
    }
    if (index === 13) {
      detail('#b9aeaa',0,.135,0,width+.74,.2,depth+.72);
      const wing = 1.06;
      const hotelHeight = 4.36;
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
      pick(index,hotelHeight+.45);
      return;
    }

    if (index === 19) {
      detail('#b5aca4',0,.17,0,width+.28,.27,depth+.58);
      detail('#824b45',0,height+.12,0,width+.3,.27,depth+.46);
      detail(snow,0,height+.27,0,width+.39,.11,depth+.49);
      for (let post=-2;post<=2;post++) {
        for (const v of [-.39,.39]) detail('#5d4a47',post*.91,.89,v,.105,1.27,.105);
      }
      detail('#fdcb7d',0,height-.02,0,width*.75,.08,.16,true);
      pick(index,height+.32);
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
    if ([3,6,9,14,15,17].includes(index)) {
      detail(slate,0,height+.32,0,width+.24,.27,depth+.24);
      detail(snow,0,height+.49,0,width+.42,.13,depth+.38);
      detail(wall,0,height+.63,depth/2-.06,width+.15,.29,.22);
      detail(snow,0,height+.8,depth/2-.06,width+.23,.07,.31);
    } else {
      piece(gable,slate,x,height+.21,z,width+.4,roof,depth+.39,face);
      piece(gable,snow,x,height+.37,z,width+.46,roof*.96,depth+.49,face);
    }
    detail('#885a50',width*.29,height+roof*.6,-depth*.24,.42,1.18,.46);
    detail(snow,width*.29,height+roof*.6+.61,-depth*.24,.53,.09,.56);
    const front = depth/2;
    detail(trim,0,.81,front,.93,1.35,.12);
    detail(accent,0,.8,front+.075,.71,1.14,.055);
    detail('#f7c17c',0,1.02,front+.12,.37,.39,.038,true);
    detail('#c99d64',.24,.7,front+.13,.065,.065,.065);
    detail('#d0d9e0',0,.21,front+.4,1.04,.13,.6);
    for (const side of [-1,1]) {
      const u = side*width*.29;
      detail(trim,u,.99,front,.89,1.02,.15);
      detail(index % 2 ? '#ffcc82' : '#f2a656',u,1.02,front+.09,.72,.78,.05,true);
      detail(accent,u,1.01,front+.13,.045,.83,.04);
      detail(accent,u,1.01,front+.13,.77,.055,.04);
      detail(snow,u,.51,front+.12,.96,.08,.24);
      detail(trim,u,height-.5,front,.66,.83,.12);
      detail('#edb26d',u,height-.5,front+.08,.48,.63,.05,true);
      detail(accent,u,height-.5,front+.11,.046,.66,.045);
      detail('#584d4d',u,height-.95,front+.08,.82,.11,.25);
      const bx = side*(width/2+.025);
      for (const v of [-.88,.84]) detail('#d69460',bx,height-.53,v,.08,.7,.58,true);
      if (index % 4 === 0) {
        detail('#2c3440',u,height-.93,front+.26,.97,.08,.49);
        for (let rail = -2; rail <= 2; rail++) detail('#29313b',u+rail*.17,height-.77,front+.48,.055,.33,.065);
        detail('#29313b',u,height-.58,front+.49,.95,.06,.09);
      }
    }
    if (index % 3 !== 2 && index !== 23 && index !== 3) {
      for (let stripe = 0; stripe < 11; stripe++) {
        const u = (stripe-5)*width*.089;
        detail(stripe%2 ? trim : accent,u,1.62,front+.27,width*.091,.14,.62);
        detail(stripe%2 ? trim : accent,u,1.54,front+.57,width*.091,.15,.1);
      }
      detail(snow,0,1.73,front+.1,width*.99,.1,.22);
    }
    const pineGreen = '#354e44';
    // Each shop gets its own silhouette or a detail recognizable from the street.
    if ([6,17].includes(index)) {
      detail('#643243',0,1.85,front+.33,width*.87,.43,.67);
      detail('#e6a965',0,1.86,front+.69,width*.76,.29,.08, true);
      detail('#774255',0,2.27,front+.1,1.16,.42,.12);
      for (let bulb=-6;bulb<=6;bulb++) {
        detail('#ffd884',bulb*.2,1.65,front+.72,.07,.07,.06,true);
      }
    } else if (index === 23) {
      detail('#c8b5a8',0,.28,front+.64,1.25,.15,.78);
      detail('#ad9488',0,.4,front+.49,1.17,.14,.61);
      const [wx,wz] = transform(0,front+.18);
      piece(sphere,pineGreen,wx,1.03,wz,.16,.16,.045);
      light(wx,1.0,wz+.037,.044,'#d56d68');
    } else {
      for (const side of [-1,1]) {
        const u = side*width*.29;
        detail('#6a5147',u,.56,front+.28,.83,.19,.26);
        const flower = index === 2 ? '#ec9b9e' : '#c36f5f';
        for (let pot=-1;pot<=1;pot++) {
          const [px,pz] = transform(u+pot*.24,front+.29);
          piece(sphere,pot === 0 ? flower : pineGreen,px,.72,pz,.12,.14,.12);
        }
      }
      if ([0,8,11,18,20,21].includes(index)) {
        detail('#6b4b45',.72,1.9,front+.25,.12,.13,.49);
        detail(accent,.73,1.76,front+.48,.12,.36,.37);
        detail('#e2b584',.80,1.76,front+.48,.03,.25,.27,true);
        detail('#9c6752',-1.27,.55,front+.51,.57,.56,.46);
        detail('#d8ae7d',-1.27,.69,front+.75,.50,.09,.045);
      }
    }
    for (let bulb = 0; bulb < 10; bulb++) {
      const u = (bulb-4.5)*width*.097;
      const [px,pz] = transform(u,front+.17);
      light(px, height+.06 - .12*Math.sin(bulb/3),pz,.055,bulb % 4 ? gold : '#d78482');
    }
    pick(index,height+roof+.3);
  }

  function neighborhoodBuilding(index) {
    const {x,z,width,depth,angle,type,color} = places[index];
    const rowhouse = type === 'rowhouse';
    const civic = type === 'church' || type === 'library';
    const height = civic ? 2.5 : rowhouse ? 1.83+(index%3)*.12 : 1.21+(index%4)*.18;
    const roof = civic ? .98 : .48+(index%4)*.1;
    const lip = rowhouse ? .05 : .19;
    const cosine = Math.cos(angle);
    const sine = Math.sin(angle);
    function detail(material,u,y,v,w,h,d,lit=false) {
      block(material,x+cosine*u+sine*v,y,z-sine*u+cosine*v,w,h,d,angle,lit);
    }
    detail('#c6c4c4',0,.075,0,width+.17,.1,depth+.19);
    detail(color,0,height/2+.12,0,width,height,depth);
    if (rowhouse || type === 'shop') {
      detail('#cac1b6',0,height+.15,0,width+lip,.13,depth+.09);
      detail(snow,0,height+.24,0,width+lip,.09,depth+.095);
    } else {
      piece(gable,'#575463',x,height+.12,z,width+lip,roof,depth+.16,angle);
      piece(gable,snow,x,height+.22,z,width+lip+.035,roof*.95,depth+.18,angle);
    }
    const upperWindow = rowhouse || civic;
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
      if (rowhouse) {
        detail('#b4c2b8',0,.064,-front-.56,width*.85,.07,.98);
        detail('#a3a790',0,.16,-front-1.02,width*.88,.22,.065);
      }
      pick(index,height+roof+.22);
    }
  }

  places.forEach((_,index) => index < adventStops ? building(index) : neighborhoodBuilding(index));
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

export function addSnow(scene) {
  const points = new Float32Array(3000);
  for (let i = 0; i < points.length; i += 3) {
    points[i] = Math.random()*(townWidth+42)-(townWidth+42)/2;
    points[i+1] = Math.random()*17;
    points[i+2] = Math.random()*(townDepth+35)-(townDepth+35)/2;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.BufferAttribute(points,3));
  const snow = new THREE.Points(geometry,new THREE.PointsMaterial({color:'#f1f5ff',size:.085,opacity:.72,transparent:true,depthWrite:false}));
  scene.add(snow);
  const snowEdge = (townWidth+42)/2;
  return delta => {
    for (let i = 0; i < points.length; i += 3) {
      points[i] += delta*.34;
      if (points[i] > snowEdge) points[i] = -snowEdge;
      points[i+1] -= delta*(.58 + (i%11)*.08);
      if (points[i+1] < .03) points[i+1] = 17;
    }
    geometry.attributes.position.needsUpdate = true;
  };
}
