import * as THREE from './vendor/three.module.min.js';

const styles = [
  {roof:'parapet', floors:2, height:1.84, detail:'stoop', scheme:0},
  {roof:'hip', floors:2, height:2.08, detail:'gallery', scheme:1},
  {roof:'gable', floors:1, height:1.24, detail:'shutters', scheme:2},
  {roof:'gable', floors:1, height:1.39, detail:'dormer', scheme:3},
  {roof:'parapet', floors:2, height:1.93, detail:'bay', scheme:4},
  {roof:'hip', floors:1, height:1.22, detail:'veranda', scheme:5},
  {roof:'gable', floors:2, height:1.96, detail:'cornice', scheme:6},
  {roof:'saltbox', floors:1, height:1.32, detail:'lean-to', scheme:7},
  {roof:'gable', floors:1, height:1.41, detail:'carriage', scheme:8},
  {roof:'hip', floors:2, height:2.17, detail:'corner', scheme:9}
];
export const houseStyleCount = styles.length;

const masonry = ['#9d675b','#7b8d87','#b3a18e','#7f778f','#a36f6b',
  '#8394a0','#977266','#a58569','#687d80','#a68b7b'];
const trimColors = ['#ead4bb','#dbcbb8','#f3dfc4','#ded1ca','#ddbfab'];
const strings = [['#ffce82'],['#ffd581','#e18583','#82c6b9','#f4a962'],['#ffe0a0','#ef9b7d']];
const snow = '#e2ebf2';

export function createHouseBuilder({piece,block,gable,sphere,cone}) {
  const saltbox = new THREE.Shape().moveTo(-.5,0).lineTo(-.15,1).lineTo(.5,0).lineTo(-.5,0);
  const asymmetrical = new THREE.ExtrudeGeometry(saltbox,{depth:1,bevelEnabled:false});
  asymmetrical.translate(0,0,-.5);
  const hip = new THREE.BufferGeometry();
  hip.setAttribute('position',new THREE.Float32BufferAttribute([
    -.5,0,-.5, .5,0,-.5, .5,0,.5, -.5,0,.5, 0,1,-.22, 0,1,.22
  ],3));
  hip.setIndex([0,4,1,1,5,2,1,4,5,2,5,3,3,4,0,3,5,4]);
  const hipRoof = hip.toNonIndexed();
  hipRoof.computeVertexNormals();
  const profiles = {gable,hip:hipRoof,saltbox:asymmetrical};

  return function house({x,z,width,depth,angle,variant,quiet=false}) {
    const style = styles[variant%styles.length];
    const {roof,detail,scheme,floors} = style;
    const height = style.height*(quiet ? .84 : 1);
    const crest = roof==='parapet' ? .23 : roof==='hip' ? .60 : .8;
    const trim = trimColors[scheme%trimColors.length];
    const front = depth/2;
    const scale = Math.min(width/1.9,1);
    const cosine = Math.cos(angle);
    const sine = Math.sin(angle);
    const sidelight = ['#e1a162','#efb579','#f7ca92'][scheme%3];
    const roofTint = ['#525366','#60515b','#56636a','#69606c'][scheme%4];

    function place(geometry,color,u,y,v,w,h,d,lit=false,yaw=0) {
      piece(geometry,color,x+cosine*u+sine*v,y,z-sine*u+cosine*v,w,h,d,angle+yaw,lit);
    }
    function fixture(color,u,y,v,w,h,d,lit=false) {
      block(color,x+cosine*u+sine*v,y,z-sine*u+cosine*v,w,h,d,angle,lit);
    }
    function bulb(color,u,y,v,size) {
      place(sphere,color,u,y,v,size,size,size,true);
    }
    function window(u,y,v,w=.33) {
      fixture(trim,u,y,v,w+.08,.42,.077);
      fixture(sidelight,u,y,v+.046,w,.32,.029,!quiet || scheme%2===0);
      fixture('#7d655b',u,y,v+.068,.025,.33,.018);
    }

    fixture('#b8b7bd',0,.077,0,width+.11,.13,depth+.12);
    fixture(masonry[scheme],0,height/2+.142,0,width,height,depth);
    fixture(trim,0,.23,0,width+.035,.052,depth+.024);
    if (roof==='parapet') {
      fixture(roofTint,0,height+.19,0,width+.045,.12,depth+.07);
      fixture(snow,0,height+.25,0,width+.062,.08,depth+.102);
      fixture(masonry[scheme],0,height+.32,front-.025,width,.14,.071);
      fixture(trim,0,height+.41,front-.025,width+.04,.053,.1);
    } else {
      place(profiles[roof],roofTint,0,height+.116,0,width+.11,crest,depth+.15);
      place(profiles[roof],snow,0,height+.205,0,width+.124,crest*.969,depth+.172);
      fixture(roofTint,width*.25,height+crest*.61,-depth*.23,.175,.49,.19);
      fixture(snow,width*.25,height+crest*.61+.257,-depth*.23,.20,.047,.222);
    }

    const door = detail==='carriage' ? width*.52 : .32*scale;
    fixture(trim,0,.48,front+.048,door+.075,.706,.083);
    fixture(['#493e49','#4b5c56','#704a4b'][scheme%3],0,.44,front+.087,door,.646,.044);
    fixture('#aca092',0,.155,front+.161,door+.14,.087,.242);
    for (const side of [-1,1]) {
      const u = side*width*.31;
      window(u,.85,front+.045,.24*scale);
      fixture(sidelight,side*(width/2+.024),height*.56,0,.047,.25,.26,!quiet);
      fixture(sidelight,u,.8,-front-.027,.20*scale,.28,.036,!quiet);
      if (floors===2) window(u,height-.24,front+.046,.22*scale);
      if (detail==='shutters' || detail==='corner') {
        for (const shutter of [-1,1]) fixture(roofTint,u+shutter*.187*scale,.85,front+.067,.058,.38,.047);
      }
    }
    if (detail==='gallery' || detail==='veranda' || detail==='corner' || detail==='lean-to') {
      const upper = detail==='gallery';
      const y = upper ? 1.24 : .96;
      const w = width*(detail==='lean-to' ? .66 : 1.02);
      fixture(roofTint,0,y,front+.254,w,.09,.57);
      fixture(snow,0,y+.053,front+.265,w+.038,.049,.58);
      for (const side of [-1,1]) fixture(trim,side*w*.43,(y+.2)/2,front+.47,.063,y-.2,.065);
      if (upper) {
        fixture('#5e5358',0,y+.25,front+.525,w,.048,.061);
        for (const u of [-.4,-.2,0,.2,.4]) fixture('#5e5358',u*w,y+.136,front+.525,.041,.23,.041);
      }
      if (detail==='corner') fixture(roofTint,width/2+.146,y,depth*.15,.328,.08,depth*.71);
    }
    if (detail==='dormer') {
      fixture(masonry[scheme],0,height+.285,front*.65,width*.35,.40,.39);
      place(gable,snow,0,height+.505,front*.65,width*.39,.25,.42, false,Math.PI/2);
      window(0,height+.305,front*.65+.2,.18);
    }
    if (detail==='bay') {
      fixture(roofTint,width*.25,1.24,front+.144,width*.34,.65,.26);
      window(width*.25,1.24,front+.299,width*.21);
      fixture(snow,width*.25,1.595,front+.154,width*.4,.07,.32);
    }
    if (detail==='cornice' || detail==='stoop') {
      fixture(trim,0,height+.085,front+.044,width,.091,.145);
      fixture('#a69a92',0,.188,front+.23,door+.14,.098,.273);
      for (const side of [-1,1]) fixture(roofTint,side*(door+.146)/2,.315,front+.28,.042,.18,.28);
    }
    if (detail==='carriage') {
      fixture('#c9b49c',0,.51,front+.115,.073,.047,.021);
      fixture(trim,0,1.025,front+.066,door+.06,.12,.057);
    }

    const colors = strings[scheme%strings.length];
    const bulbCount = quiet ? 6 : 9;
    for (let i=0;i<bulbCount;i++) {
      const u = (i/(bulbCount-1)-.5)*width*.89;
      const y = height+.085-.09*Math.sin(Math.PI*i/(bulbCount-1));
      bulb(colors[i%colors.length],u,y,front+.085,quiet ? .051 : .076);
      if (!quiet && scheme%3===1) bulb(colors[i%colors.length],u,y,-front-.087,.060);
    }
    if (!quiet) {
      for (const side of [-1,1]) {
        for (const v of [-.34,0,.34]) {
          bulb(colors[(side===1 ? 1 : 0)%colors.length],side*(width/2+.046),height+.055,v*depth,.064);
        }
      }
      const wreath = .143*scale;
      for (let step=0;step<6;step++) {
        const turn=step*Math.PI/3;
        place(sphere,'#36594b',Math.cos(turn)*wreath,.62+Math.sin(turn)*wreath,front+.118,.065,.061,.045);
      }
      fixture('#b84654',0,.50,front+.155,.153,.056,.041);
      if (scheme%3===0 && width>1.55) {
        for (const side of [-1,1]) {
          fixture('#9c6757',side*width*.39,.19,front+.28,.19,.21,.19);
          place(cone,'#3c6555',side*width*.39,.46,front+.28,.14,.38,.14);
          bulb('#f9c77c',side*width*.39,.63,front+.28,.045);
        }
      }
    }
    return height+crest+.27;
  };
}
