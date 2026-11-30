import * as THREE from './vendor/three.module.min.js';

const gold = '#ffdaa0';
const warmLights = [gold,'#fff0c0','#ffd188'];
const coloredLights = [gold,'#f48a80','#88c5ad','#9ccced'];
const snow = '#dbe7ed';

const birchBranches = [
  [[0,.47,0],[-.38,1.43,.03]], [[-.19,.94,0],[-.59,1.65,-.13]],
  [[0,.83,0],[.39,1.61,.20]], [[.23,1.30,.12],[.53,1.87,.05]],
  [[0,1.22,0],[-.13,2.03,-.32]], [[0,1.44,0],[.14,2.15,.13]]
];

function branchGeometry(from,to) {
  const base = new THREE.Vector3(...from);
  const tip = new THREE.Vector3(...to);
  const direction = tip.clone().sub(base);
  const geometry = new THREE.CylinderGeometry(.019,.052,direction.length(),6);
  const rotation = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),direction.normalize());
  const position = base.lerp(tip,.5);
  return geometry.applyQuaternion(rotation).translate(position.x,position.y,position.z);
}

export const treeVarieties = ['oak','birch','spruce','magnolia','cypress','holly'];

export function createTownTree({piece,cone,cylinder,canopy}) {
  const branches = birchBranches.map(([from,to]) => branchGeometry(from,to));
  const tiers = [
    [.74,.78,.79],[1.07,.61,.76],[1.36,.44,.69],[1.62,.29,.60]
  ];

  return function plant(x,z,scale,kind,seed,park) {
    const yaw = seed*.71;
    const cosine = Math.cos(yaw);
    const sine = Math.sin(yaw);
    const palette = park && seed%3 !== 0 ? coloredLights : warmLights;
    function form(geometry,color,u,y,v,w,h,d,lit=false) {
      piece(geometry,color,x+scale*(cosine*u+sine*v),scale*y,z+scale*(cosine*v-sine*u),
        scale*w,scale*h,scale*d,yaw,lit);
    }
    function light(color,u,y,v,radius=.080) {
      form(canopy,color,u,y,v,radius,radius,radius,true);
    }
    function necklace(y,radius,depth,count,phase=.0,drape=.045) {
      for (let i=0;i<count;i++) {
        const turn=i/count*Math.PI*2+phase;
        light(palette[(i+seed)%palette.length],Math.cos(turn)*radius,y+Math.sin(turn*2)*drape,
          Math.sin(turn)*depth);
      }
    }
    function bough(u,y,v,w,h,d,color) {
      form(canopy,color,u,y,v,w,h,d);
      form(canopy,snow,u-.025,y+h*.34,v,w*.81,h*.63,d*.82);
    }

    switch (kind) {
      case 'oak':
        form(cylinder,'#685750',0,.65,0,.128,1.29,.123);
        bough(0,1.64,0,.64,.46,.54,'#67827b');
        bough(-.43,1.42,.06,.48,.33,.43,'#69877d');
        bough(.41,1.48,-.08,.46,.37,.41,'#587b72');
        bough(.03,1.47,.35,.43,.34,.38,'#637e74');
        necklace(1.40,.82,.61,14);
        necklace(1.12,.121,.12,5,.21,.09);
        break;
      case 'birch':
        form(cylinder,'#d5d5cd',0,.94,0,.07,1.87,.065);
        for (let stripe=0;stripe<6;stripe++) {
          form(cylinder,'#77727a',0,.34+stripe*.21,0,.073,.035,.068);
        }
        for (const [i,branch] of branches.entries()) {
          form(branch,i%2?'#b6bac0':'#d8d9d5',0,0,0,1,1,1);
          const [tx,ty,tz] = birchBranches[i][1];
          light(palette[i%palette.length],tx,ty,tz,.074);
          light(palette[(i+1)%palette.length],tx*.86,ty-.17,tz*.88,.071);
        }
        necklace(.72,.094,.096,6,.07,.21);
        break;
      case 'spruce':
        form(cylinder,'#6b5750',0,.26,0,.115,.52,.105);
        for (const [i,[y,r,h]] of tiers.entries()) {
          form(cone,i%2?'#3f675e':'#325951',0,y,0,r,h,r*.91);
          form(cone,snow,0,y+.16,0,r*.66,h*.78,r*.60);
          necklace(y-h*.29,r*.84,r*.78,9,i*.68,.032);
        }
        light(gold,0,1.96,0,.087);
        break;
      case 'magnolia':
        form(cylinder,'#706057',0,.44,0,.107,.88,.115);
        bough(0,1.29,0,.63,.68,.56,'#426256');
        bough(.3,1.13,-.21,.31,.44,.31,'#486b5b');
        bough(-.27,1.24,.19,.28,.4,.3,'#4a7162');
        necklace(1.02,.55,.49,11,.5);
        necklace(1.50,.60,.53,12,.07);
        break;
      case 'cypress':
        form(cylinder,'#726257',0,.33,0,.091,.66,.087);
        bough(0,1.23,0,.36,.9,.31,'#426b65');
        bough(.083,1.35,.06,.22,.65,.22,'#48756b');
        bough(-.12,1.11,-.02,.23,.54,.20,'#3b605a');
        for (let step=0;step<14;step++) {
          const turn=step*.93;
          const radius=.38-.017*step;
          light(palette[step%palette.length],Math.cos(turn)*radius,
            .65+step*.102,Math.sin(turn)*radius*.90,.073);
        }
        break;
      case 'holly':
        form(cylinder,'#6a534f',0,.33,0,.082,.65,.08);
        bough(0,.98,0,.52,.43,.46,'#365c4f');
        bough(.27,.85,.12,.29,.29,.31,'#467059');
        bough(-.24,.91,-.12,.29,.31,.30,'#3a6554');
        necklace(.95,.54,.46,10,.48,.068);
        for (const [u,y,v] of [[.3,1.13,.24],[-.29,1.11,.31],[.15,1.19,-.32]]) {
          form(canopy,'#bd6b70',u,y,v,.068,.065,.065);
        }
        break;
    }
  };
}

export function treeTopper() {
  const outline = new THREE.Shape();
  for (let i=0;i<10;i++) {
    const angle = Math.PI/2+i*Math.PI/5;
    const radius = i%2 ? .44 : 1;
    const x = Math.cos(angle)*radius;
    const y = Math.sin(angle)*radius;
    if (i) outline.lineTo(x,y);
    else outline.moveTo(x,y);
  }
  outline.closePath();
  return new THREE.ExtrudeGeometry(outline,{depth:.28,bevelEnabled:false});
}
