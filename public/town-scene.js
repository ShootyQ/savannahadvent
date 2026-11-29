import * as THREE from './vendor/three.module.min.js';
import {places} from './town-layout.js';
import {buildStreets} from './town-streets.js';

export function buildTown(scene) {
  const box = new THREE.BoxGeometry();
  const cone = new THREE.ConeGeometry(1, 1, 9);
  const cylinder = new THREE.CylinderGeometry(1,1,1,16);
  const sphere = new THREE.IcosahedronGeometry(1, 1);
  const shape = new THREE.Shape().moveTo(-.5, 0).lineTo(0, 1).lineTo(.5, 0).lineTo(-.5, 0);
  const gable = new THREE.ExtrudeGeometry(shape, {depth: 1, bevelEnabled: false});
  gable.translate(0, 0, -.5);
  const bundles = new Map();
  const pickers = [];
  const anchor = new THREE.Object3D();
  const quarterTurn = Math.PI / 2;
  const snow = '#e4ecf3';
  const slate = '#303946';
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
    if (Math.abs(x)<6 && Math.abs(z)<9) {
      const glow = new THREE.PointLight('#ffb369',13,4.1,2);
      glow.position.set(x,1.87,z);
      scene.add(glow);
    }
  }

  block('#303a52',0,-1.15,0,39,1.8,33);
  block('#b6c9da',0,-.22,0,39.2,.27,33.2);
  block(snow,0,-.08,0,38.7,.2,32.7);
  buildStreets(block,lamp);
  block('#bac9d4',0,.08,0,10.2,.1,15);
  block('#d2dce4',0,.14,0,9.6,.08,14.3);
  for (let i = 0; i < 21; i++) {
    for (let j = 0; j < 31; j++) {
      if ((i*7+j*5)%8 > 2) continue;
      block((i+j)%3 ? '#b9c9d6' : '#e4ecf3',(i-10)*.45,.19,(j-15)*.45,.37,.025,.36);
    }
  }
  piece(new THREE.CylinderGeometry(1,1,1,32),'#829aab',0,.22,0,2.3,.27,2.3);
  piece(new THREE.CylinderGeometry(1,1,1,32),snow,0,.36,0,2.2,.17,2.2);
  pine(0,0,1.76,true);
  for (const x of [-4.25,4.25]) {
    for (const z of [-3.5,3.5]) {
      block('#765951',x,.37,z,.9,.16,.4);
      block('#514e50',x-.31,.22,z,.12,.35,.43);
      block('#514e50',x+.31,.22,z,.12,.35,.43);
    }
  }

  function building(index, x, z) {
    const [name, wall] = places[index];
    const width = index === 23 ? 3.28 : 3.55 + (index % 4)*.22;
    const depth = 3.7 + ((index+1)%3)*.18;
    const height = index === 12 ? 4.6 : index === 19 ? 2.1 : 2.58 + (index*13%8)*.21;
    const roof = index === 23 ? 1.72 : .72 + (index%5)*.18;
    const face = index % 4 === 3 && index !== 23 ? quarterTurn : 0;
    const palette = ['#923f49','#376863','#976b45','#5d596f'];
    const accent = palette[index % palette.length];
    const trim = index % 3 ? '#d6c0a3' : '#e1d6c5';
    const transform = (u,v) => [x + Math.cos(face)*u + Math.sin(face)*v, z - Math.sin(face)*u + Math.cos(face)*v];
    function detail(color, u, y, v, w, h, d, glowing = false) {
      const [px,pz] = transform(u,v);
      block(color,px,y,pz,w,h,d,face,glowing);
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
    if ([5,12,16,19].includes(index) || index % 5 === 4) {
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
    if (index % 3 !== 2) {
      for (let stripe = 0; stripe < 11; stripe++) {
        const u = (stripe-5)*width*.089;
        detail(stripe%2 ? trim : accent,u,1.62,front+.27,width*.091,.14,.62);
        detail(stripe%2 ? trim : accent,u,1.54,front+.57,width*.091,.15,.1);
      }
      detail(snow,0,1.73,front+.1,width*.99,.1,.22);
    }
    const pineGreen = '#354e44';
    // Each shop gets its own silhouette or a detail recognizable from the street.
    if ([5,16].includes(index)) {
      detail('#643243',0,1.85,front+.33,width*.87,.43,.67);
      detail('#e6a965',0,1.86,front+.69,width*.76,.29,.08, true);
      detail('#774255',0,2.27,front+.1,1.16,.42,.12);
      for (let bulb=-6;bulb<=6;bulb++) {
        detail('#ffd884',bulb*.2,1.65,front+.72,.07,.07,.06,true);
      }
    } else if (index === 12) {
      for (let floor=0;floor<2;floor++) {
        for (let window=-1;window<=1;window++) {
          detail(trim,window*.96,2.1+floor*.9,front,.55,.69,.09);
          detail('#f7c383',window*.96,2.1+floor*.9,front+.07,.39,.53,.05,true);
        }
      }
      detail('#3d383b',0,1.67,front+.37,1.5,.14,.93);
      detail('#d2af83',-.58,.94,front+.69,.09,1.4,.09);
      detail('#d2af83',.58,.94,front+.69,.09,1.4,.09);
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
        const flower = index === 1 || index === 2 ? '#ec9b9e' : '#c36f5f';
        for (let pot=-1;pot<=1;pot++) {
          const [px,pz] = transform(u+pot*.24,front+.29);
          piece(sphere,pot === 0 ? flower : pineGreen,px,.72,pz,.12,.14,.12);
        }
      }
      if ([7,11,18,20,21].includes(index)) {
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
    const hit = new THREE.Mesh(box, new THREE.MeshBasicMaterial());
    hit.position.set(x,(height+roof)/2,z);
    hit.scale.set(width+.36,height+roof,depth+.38);
    hit.rotation.y = face;
    hit.updateMatrixWorld();
    hit.userData = {name,index,x,z,height:height+roof};
    pickers.push(hit);
  }
  let index = 0;
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 6; col++) {
      if (row > 0 && row < 4 && (col === 2 || col === 3)) continue;
      const x = (col-2.5)*6;
      const z = (row-2)*6;
      building(index++,x,z);
      if ((row+col)%3 === 0) pine(x-2.3,z-1.8,.58);
    }
  }
  for (const side of [-1,1]) {
    for (let n = 0; n < 13; n++) {
      const scale = .58 + (n*11%9)*.09;
      pine(side*(18.2+(n%2)*.48),n*2.5-15,scale);
      const x = (n-4)*4.1;
      if (n < 9 && (side < 0 || x > -2)) pine(x,side*15.6,scale*.86);
    }
  }
  for (const {geometry,color,luminous,matrices} of bundles.values()) {
    const material = luminous ? new THREE.MeshBasicMaterial({color}) : new THREE.MeshStandardMaterial({color,roughness:.89});
    const mesh = new THREE.InstancedMesh(geometry,material,matrices.length);
    matrices.forEach((matrix,i) => mesh.setMatrixAt(i,matrix));
    scene.add(mesh);
  }
  return pickers;
}

export function addSnow(scene) {
  const points = new Float32Array(1200);
  for (let i = 0; i < points.length; i += 3) {
    points[i] = Math.random()*54-27;
    points[i+1] = Math.random()*17;
    points[i+2] = Math.random()*48-24;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.BufferAttribute(points,3));
  const snow = new THREE.Points(geometry,new THREE.PointsMaterial({color:'#f1f5ff',size:.085,opacity:.72,transparent:true,depthWrite:false}));
  scene.add(snow);
  return delta => {
    for (let i = 0; i < points.length; i += 3) {
      points[i] += delta*.34;
      if (points[i] > 27) points[i] = -27;
      points[i+1] -= delta*(.58 + (i%11)*.08);
      if (points[i+1] < .03) points[i+1] = 17;
    }
    geometry.attributes.position.needsUpdate = true;
  };
}
