import * as THREE from './vendor/three.module.min.js';

// The order follows the legend on the town plan.
export const storefronts = [
  ['BAKERY','#934c4f','#eac69e',2.65,.82,'gable','bread','stripe'],
  ['BOOKS','#315650','#d5b589',3.58,.64,'parapet','books','none'],
  ['FLOWERS','#476e5c','#c9dfc2',2.49,1.1,'glass','flowers','none'],
  ['TAKEOUT','#9d453f','#e8bd86',2.02,.52,'parapet','hatch','solid'],
  ['SWEETS','#a55472','#ffdec2',2.31,.88,'gable','candy','stripe'],
  ['TAILOR','#686386','#e4c6aa',3.1,.63,'gable','dress','solid'],
  ['CINEMA','#842f46','#f5bf78',3.3,.64,'stepped','film','none'],
  ['HARDWARE','#5d6451','#d9bb92',2.39,.95,'gable','tools','solid'],
  ['CAFE','#41665c','#eed1a5',2.58,1,'gable','coffee','stripe'],
  ['RECORDS','#52446f','#dcc1ac',2.83,.61,'parapet','vinyl','none'],
  ['BATH','#567789','#d0e6df',2.46,.82,'gable','soap','none'],
  ['PIZZA','#ad5045','#f2d0a7',2.43,1,'gable','pizza','stripe'],
  ['PAPER','#4f688d','#d9c7af',2.8,.75,'gable','paper','solid'],
  ['HOTEL','#785343','#f1cca0',4.36,.7,'hotel','hotel','none'],
  ['BOTTLES','#454d61','#dfc2a3',2.57,.58,'parapet','bottles','none'],
  ['GAMES','#426076','#e6cc9f',2.87,.73,'stepped','dice','none'],
  ['ORNAMENTS','#51705a','#eac3a2',2.5,.86,'gable','bauble','stripe'],
  ['THEATER','#7d3451','#f4cc96',3.44,.7,'stepped','stage','none'],
  ['MARKET','#52664a','#e3c898',2.35,.86,'gable','produce','solid'],
  ['TROLLEY','#70503b','#eac28b',1.48,.5,'shelter','clock','none'],
  ['ICE CREAM','#a1658c','#f9dcca',2.28,1.04,'gable','ice','stripe'],
  ['BISTRO','#6f4b4f','#e7c4a0',2.92,.82,'gable','table','solid'],
  ['DAY SPA','#607d83','#d7e3d6',2.44,.93,'gable','spa','none'],
  ['', '#983d48','#e6c5a4',2.42,1.42,'gable','home','none']
];

const letters = {
  A:'010101111101101',B:'110101110101110',C:'011100100100011',D:'110101101101110',
  E:'111100110100111',F:'111100110100100',G:'011100101101011',H:'101101111101101',
  I:'111010010010111',J:'001001001101010',K:'101101110101101',L:'100100100100111',
  M:'101111111101101',N:'101111111111101',O:'010101101101010',P:'110101110100100',
  Q:'010101101111011',R:'110101110101101',S:'011100010001110',T:'111010010010010',
  U:'101101101101111',V:'101101101101010',W:'101101111111101',X:'101101010101101',
  Y:'101101010010010',Z:'111001010100111'
};

function wordmark(word) {
  const positions = [];
  const indices = [];
  const columns = word.length*4-1;
  for (let letter=0;letter<word.length;letter++) {
    const pixels = letters[word[letter]];
    if (!pixels) continue;
    for (let pixel=0;pixel<15;pixel++) {
      if (pixels[pixel] !== '1') continue;
      const x = (letter*4+pixel%3)/columns-.5;
      const y = .5-Math.floor(pixel/3)/5;
      const i = positions.length/3;
      positions.push(x,y-.18,0,x+.92/columns,y-.18,0,x+.92/columns,y,0,x,y,0);
      indices.push(i,i+1,i+2,i,i+2,i+3);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function createShopfront({piece,block,sphere,cone,cylinder}) {
  const lettering = new Map();
  const disc = new THREE.CylinderGeometry(1,1,1,20).rotateX(Math.PI/2);
  const greenery = '#3b6351';
  const bulbs = ['#ffd282','#f58a88','#92d2c4','#ffe7b5'];

  return function dress({index,x,z,width,depth,angle}) {
    const [name,paint,trim,height,,roof,theme,awning] = storefronts[index];
    const front = depth/2;
    const cosine = Math.cos(angle);
    const sine = Math.sin(angle);
    const unit = Math.min(width/2,1);
    const shopY = roof==='hotel' ? 2.13 : roof==='shelter' ? 1.77 : Math.min(height-.37,1.82);
    const sill = front+.2;

    function place(geometry,color,u,y,v,w,h,d,lit=false) {
      piece(geometry,color,x+cosine*u+sine*v,y,z-sine*u+cosine*v,w,h,d,angle,lit);
    }
    function detail(color,u,y,v,w,h,d,lit=false) {
      block(color,x+cosine*u+sine*v,y,z-sine*u+cosine*v,w,h,d,angle,lit);
    }
    const round = (color,u,y,v,rad,thick,lit=false) => place(disc,color,u,y,v,rad,rad,thick,lit);
    const bulb = (color,u,y,v,size=.080) => place(sphere,color,u,y,v,size,size,size,true);

    function sign(y,depthOffset,span) {
      if (!name) return;
      detail(trim,0,y,front+depthOffset,span+.06,.30,.07);
      detail(paint,0,y,front+depthOffset+.046,span,.238,.043);
      if (!lettering.has(name)) lettering.set(name,wordmark(name));
      place(lettering.get(name),'#fff0bd',0,y,front+depthOffset+.072,
        Math.min(span-.10,name.length*.145),.16,1,true);
    }

    function wreath(u,y,v,radius) {
      radius *= 1.26;
      for (let i=0;i<12;i++) {
        const angle = i*Math.PI/6;
        place(sphere,greenery,u+radius*Math.cos(angle),y+radius*Math.sin(angle),v,.081,.080,.040);
      }
      detail('#c84b59',u,y-radius,v+.042,.195,.078,.039);
      detail('#e2747d',u,y-radius-.045,v+.06,.066,.13,.032);
    }

    function tree(u,y,v,size) {
      detail('#975f54',u,y-.19*size,v,.24*size,.20*size,.22*size);
      place(cone,greenery,u,y+.08*size,v,.26*size,.45*size,.23*size);
      place(cone,'#4f7a64',u,y+.27*size,v,.18*size,.34*size,.17*size);
      bulb('#ffca82',u,y+.43*size,v,.054*size);
    }

    if (roof!=='hotel' && roof!=='shelter' && theme!=='home') {
      const windowWidth = Math.min(width*.36,.95);
      for (const side of [-1,1]) {
        const u = side*width*.27;
        detail(paint,u,1.03,front+.072,windowWidth,.96,.14);
        detail('#b88561',u,1.03,front+.151,windowWidth*.85,.78,.052,true);
        detail(trim,u,.62,front+.17,windowWidth+.04,.072,.18);
      }
      if (awning!=='none') {
        for (let stripe=-4;stripe<=4;stripe++) {
          const color = awning==='stripe' && stripe%2===0 ? trim : paint;
          detail(color,stripe*width*.094,1.49,front+.215,width*.095,.105,.40);
          detail(color,stripe*width*.094,1.42,front+.405,width*.095,.124,.056);
        }
      }
    }
    sign(shopY,roof==='shelter' ? .21 : .20,width*(roof==='hotel' ? .55 : .71));
    // Roofline lights wrap the side and rear eaves so they're visible from the map camera.
    for (const end of [-1,1]) {
      const eave = height+.13;
      for (let i=0;i<11;i++) {
        const u = (i/10-.5)*width*.92;
        const y = eave-.10*Math.sin(i/10*Math.PI);
        detail(i%2?'#38664d':'#2b563f',u,y+.027,end*(front+.083),width*.092,.051,.058);
        bulb(bulbs[(i+index+2*end+4)%bulbs.length],u,y,end*(front+.115));
      }
      for (let i=0;i<5;i++) {
        bulb(bulbs[(i+index)%bulbs.length],end*(width/2+.082),eave,(i/4-.5)*depth*.90,.074);
      }
    }
    if (theme==='home') {
      wreath(0,1.06,front+.146,.178);
      for (const side of [-1,1]) {
        tree(side*width*.32,.48,front+.18,1.0);
        detail(side>0?'#ae6e61':'#567460',side*.44,.38,front+.31,.20,.19,.17);
        detail('#e5be82',side*.44,.39,front+.404,.042,.20,.018);
      }
      return;
    }
    const doorwayV = front+.17;
    if (roof==='hotel' || roof==='shelter') {
      for (const side of [-1,1]) {
        wreath(side*width*.28,shopY-.38,front+.225,.15);
        tree(side*width*.34,.53,front+.18,1.12);
      }
      if (theme==='clock') {
        round('#503d40',0,shopY+.34,front+.24,.205,.09);
        round('#f8db9c',0,shopY+.34,front+.294,.153,.036,true);
        detail(paint,0,shopY+.39,front+.32,.027,.101,.023);
        detail(paint,.037,shopY+.335,front+.32,.081,.025,.023);
      } else {
        for (let i=0;i<9;i++) {
          const u=(i/8-.5)*width*.64;
          const y=1.79-.15*Math.sin(i/8*Math.PI);
          place(sphere,greenery,u,y,front+.42,.105,.059,.044);
          if (i%2===0) bulb('#f8ca76',u,y-.047,front+.46,.046);
        }
      }
      return;
    }

    const small = (color,u,y,w,h,d=.073) => detail(color,u,y,sill,w,h,d);
    function windowStock(columns) {
      for (const side of [-1,1]) {
        for (const [i,color] of columns.entries()) {
          const u = side*width*.26+(i-(columns.length-1)/2)*.12*unit;
          small(color,u,.87,.088*unit,.26);
          small(trim,u,.729,.10*unit,.035);
        }
      }
    }
    switch(theme) {
      case 'bread':
        for (const u of [-.62,-.40,.39,.62]) place(sphere,'#e7aa61',u*unit,.81,sill,.115*unit,.082,.055);
        round('#dbae75',0,shopY+.39,front+.16,.21,.08);
        for (const u of [-.082,0,.082]) detail('#f6d397',u,shopY+.4,front+.22,.022,.145,.028);
        break;
      case 'books':
        windowStock(['#725466','#446960','#d4a76e','#744c47']);
        small(trim,0,shopY+.37,.61,.078);
        for (const [i,color] of ['#a95f66','#d5b57f','#6d9185'].entries()) small(color,(i-1)*.16,shopY+.50,.13,.23);
        break;
      case 'flowers':
        for (const side of [-1,1]) {
          for (const i of [-1,0,1]) {
            const u = side*width*.28+i*.14*unit;
            small('#a06b57',u,.69,.117,.10);
            place(sphere,i%2?'#d8a6ae':'#db846f',u,.83,sill,.076,.09,.046);
          }
          tree(side*width*.34,.49,front+.155,.67);
        }
        wreath(0,shopY+.43,doorwayV,.14);
        break;
      case 'hatch':
        small(paint,0,.91,width*.52,.53);
        detail('#ffd095',0,.97,sill+.048,width*.44,.33,.04,true);
        small(trim,0,.73,width*.61,.09,.13);
        for (const side of [-1,1]) bulb('#e89a69',side*width*.33,1.36,sill,.093);
        break;
      case 'candy':
        for (const side of [-1,1]) {
          for (let stripe=0;stripe<6;stripe++) small(stripe%2?'#ca6479':'#f7e2c7',side*width*.32,.46+stripe*.125,.091,.127);
          small('#f7e2c7',side*width*.28,1.13,.15,.084);
        }
        round('#f5dfc5',0,shopY+.38,front+.19,.21,.084);
        for (const u of [-.10,0,.1]) small('#c9687c',u,shopY+.38,.041,.24,.105);
        break;
      case 'dress':
        for (const side of [-1,1]) {
          const u=side*width*.25;
          small(trim,u,.92,.05,.31);
          place(cone,side>0?'#785e87':'#b07578',u,.90,sill,.145,.32,.055);
          bulb(trim,u,1.13,sill,.051);
        }
        break;
      case 'film':
      case 'stage': {
        const cinema = theme==='film';
        detail(paint,0,shopY+.42,front+.26,width*.77,.28,.37);
        detail(cinema?'#ffd58f':'#dc7880',0,shopY+.42,front+.464,width*.68,.20,.044,true);
        for (let i=0;i<11;i++) bulb('#ffd383',(i/10-.5)*width*.71,shopY+.26,front+.50,.052);
        if (cinema) {
          for (const u of [-.26,0,.26]) detail(trim,u,height-.54,front+.11,.065,.99,.085);
          round(paint,0,height+.26,front+.11,.27,.09);
          for (const u of [-.09,.09]) bulb('#f6bd7d',u,height+.28,front+.19,.072);
        } else {
          for (const side of [-1,1]) {
            const u=side*width*.42;
            small(trim,u,1.21,.145,1.08,.13);
            small(paint,u,2.29,.18,.37,.15);
          }
          wreath(0,height-.36,front+.16,.23);
        }
        break;
      }
      case 'tools':
        windowStock(['#665658','#89918d','#c19366','#737272']);
        for (const side of [-1,1]) small('#a27d57',side*width*.31,.39,.29,.25,.19);
        small('#babbad',0,shopY+.42,.29,.12);
        small('#8a6c56',0,shopY+.27,.085,.28);
        break;
      case 'coffee':
        for (const side of [-1,1]) {
          place(cylinder,trim,side*width*.27,.86,sill,.092,.143,.078);
          place(cylinder,paint,side*width*.27,.77,sill,.133,.03,.10);
        }
        place(cylinder,'#e6ccb1',0,shopY+.42,sill,.16,.22,.092);
        small(paint,.156,shopY+.42,.105,.138,.067);
        break;
      case 'vinyl':
        for (const side of [-1,1]) round('#403646',side*width*.26,.98,sill,.178,.052);
        round('#332d45',0,shopY+.43,sill,.24,.08);
        round('#e59382',0,shopY+.43,sill+.05,.085,.035,true);
        break;
      case 'soap':
      case 'spa':
        for (const side of [-1,1]) {
          const u=side*width*.26;
          small('#b7e0db',u,.93,.34,.32);
          small(trim,u,.82,.38,.072);
          if(theme==='spa') {
            small('#b28466',u,1.24,.13,.15);
            bulb('#f9ca85',u,1.23,sill+.05,.06);
          }
        }
        wreath(0,shopY+.41,doorwayV,.16);
        break;
      case 'pizza':
        round('#ecbb77',0,shopY+.40,sill,.242,.079);
        round('#d19663',0,shopY+.40,sill+.052,.20,.046);
        for (const [u,y] of [[-.105,.04],[.09,.078],[.06,-.09],[-.08,-.08]]) {
          round('#ba6054',u,shopY+.40+y,sill+.08,.044,.025);
        }
        break;
      case 'paper':
        windowStock(['#dfcdc1','#c37985','#8cb5ad','#d9bc83']);
        for (const u of [-.11,0,.11]) small(trim,u,shopY+.42,.075,.25);
        break;
      case 'bottles':
        windowStock(['#617256','#615980','#bf8870','#8aa07c']);
        for (const u of [-.09,.09]) {
          place(cylinder,'#7f946d',u,shopY+.40,sill,.065,.19,.047);
          place(cylinder,'#aebe93',u,shopY+.53,sill,.037,.09,.041);
        }
        break;
      case 'dice':
        for (const side of [-1,1]) {
          small(trim,side*.18,shopY+.39,.23,.23,.09);
          for (const offset of [-.06,.06]) bulb(paint,side*.18+offset,shopY+.39+offset,sill+.058,.026);
        }
        break;
      case 'bauble':
        for (const side of [-1,1]) {
          bulb(side>0?'#e7937d':'#84b8ab',side*width*.25,.97,sill,.119);
          small(trim,side*width*.25,1.095,.06,.062);
        }
        wreath(0,shopY+.42,sill,.19);
        break;
      case 'produce':
        for (const side of [-1,1]) {
          const u=side*width*.30;
          small('#a27f5d',u,.37,.34,.17,.20);
          for (const i of [-1,0,1]) place(sphere,i?'#da8c60':'#a4a86a',u+i*.10,.48,sill,.06,.052,.054);
        }
        break;
      case 'ice':
        place(cone,'#bd8c68',0,shopY+.38,sill,.13,.23,.08);
        place(sphere,'#f5b0bd',0,shopY+.56,sill,.166,.135,.084);
        bulb('#d77583',0,shopY+.69,sill,.052);
        break;
      case 'table':
        for (const side of [-1,1]) {
          const u = side*width*.30;
          small(paint,u,.39,.064,.28,.07);
          place(cylinder,trim,u,.57,sill,.22,.06,.13);
          bulb('#ffcd84',u,.65,sill,.045);
        }
        break;
    }
    if (!['flowers','soap','spa','stage','bauble'].includes(theme)) wreath(0,1.13,doorwayV,.115);
  };
}
