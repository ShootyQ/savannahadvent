import {Color} from './vendor/three.module.min.js';

const northSouth = [-12,-6,6,12].map(x => [x,0,1.42,29.8]);
const mainStreet = [-9,9].map(z => [0,z,37,1.56]);
const sideLanes = [-3,3].flatMap(z => [-12,12].map(x => [x,z,12,1.22]));
const roads = [...northSouth,...mainStreet,...sideLanes];
const lamps = [
  ...[-4.26,4.26].flatMap(x => [-6.25,6.25].map(z => [x,z])),
  ...[-11.05,-5.04,5.04,11.05].flatMap(x => [-8.08,8.08].map(z => [x,z])),
  ...[-13.04,13.04].flatMap(x => [-3.82,3.82].map(z => [x,z])),
  [-15.9,14.1],[-6.6,14.2],[6.6,14.2],[15.9,14.1]
];

export function buildStreets(block, lamp) {
  for (const [x,z,w,d] of roads) {
    block('#c2c2c3',x,.046,z,w+.48,.05,d+.48);
    block('#4b474e',x,.061,z,w,.05,d);
    const vertical = d > w;
    const half = (vertical ? d : w)/2;
    for (let offset = -half+.22; offset < half-.13; offset+=.44) {
      for (const lane of [-1,0,1]) {
        const local = lane*.39;
        const along = offset + (lane === 0 ? .14 : 0);
        const px = x+(vertical ? local : along);
        const pz = z+(vertical ? along : local);
        const distance = Math.min(...lamps.map(([lx,lz]) => (lx-px)**2+(lz-pz)**2));
        const shade = Math.abs(Math.round(px*17+pz*37))%4;
        const warm = Math.max(0, Math.min(4,Math.round(4-distance*1.5)))/5;
        const color = new Color(['#61575a','#6c5c5c','#69595a','#756569'][shade])
          .lerp(new Color('#b5996c'),warm).getHexString();
        block('#'+color,px,vertical ? .095 : .105,pz,vertical ? .33 : .38,.028,vertical ? .38 : .33);
      }
    }
  }

  for (const z of [-9,9]) {
    for (const x of [-4.25,4.25]) {
      for (let stripe = -2; stripe <= 2; stripe++) {
        block('#d9d0bb',x+stripe*.23,.128,z,.125,.024,1.13);
      }
    }
  }
  lamps.forEach(([x,z]) => lamp(x,z));
  // Rails along the near edge and a short heritage trolley at the stop.
  block('#a7a2a0',-8.8,.055,15.05,12,.07,1.22);
  for (const z of [14.74,15.35]) block('#665d58',-8.8,.11,z,12,.04,.08);
  for (let i=0;i<24;i++) block('#756459',-14.5+i*.48,.081,15.05,.12,.055,1.02);
  block('#532d35',-9,.42,15,3.1,.48,1.05);
  block('#95434b',-9,.9,15,3.05,.68,1);
  block('#7b403b',-9,1.34,15,3.28,.24,1.18);
  block('#e1e9ee',-9,1.5,15,3.34,.11,1.23);
  for (const side of [-1,1]) {
    for (let pane = -2; pane <= 2; pane++) {
      block('#ba8862',-9+pane*.5,.98,15+side*.512,.39,.49,.045);
      block('#ffca78',-9+pane*.5,.99,15+side*.54,.31,.38,.035,0,true);
    }
    block('#ecc486',-9,.54,15+side*.54,2.95,.075,.06);
  }
  for (const side of [-1,1]) {
    block('#ffd390',-9+side*1.53,.55,15,.05,.18,.2,0,true);
  }
}
