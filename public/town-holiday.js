import {sitePoint} from './town-layout.js?v=13';

const evergreen = '#315a46';
const brass = '#ffcd8a';
const red = '#b24250';
const cream = '#e8dcc6';
const bulbs = [brass,'#ffe7ae','#e98179',brass,'#a3d7bc'];

export function decorateSquare({piece,block,canopy}) {
  const dot = (color,x,y,z,size,lit=false) => piece(canopy,color,x,y,z,size,size,size,0,lit);
  const [cx,cz] = sitePoint(732,397);
  function parcel(x,z,size,color,ribbon,yaw) {
    block(color,x,.19+size*.34,z,size,size*.68,size*.83,yaw);
    block(ribbon,x,.197+size*.68,z,size*.20,.035,size*.86,yaw);
    block(ribbon,x,.20+size*.68,z,size*.99,.035,size*.16,yaw);
    dot(ribbon,x,.24+size*.68,z,.074);
  }

  for (const [i,[dx,dz,size]] of [[-1.15,.72,.47],[-.80,1.12,.36],[-.25,1.52,.65],
    [.42,1.46,.41],[.86,1.24,.52],[1.2,.80,.36],[1.55,.43,.53],[-1.38,-.34,.39],
    [-.97,-1.12,.45],[.96,-1.03,.37],[1.52,-.28,.40]].entries()) {
    parcel(cx+dx*1.24,cz+dz*1.24,size*1.12,[red,'#436c58','#b77c5a'][i%3],i%3===1?cream:'#e5bd76',i*.39);
  }

  function post(x,z,height) {
    block('#38343b',x,.15,z,.34,.28,.34);
    block('#51434a',x,height/2,z,.105,height,.105);
    dot(brass,x,height+.09,z,.112,true);
    for (let i=0;i<6;i++) {
      const a=i*Math.PI/3;
      dot(evergreen,x+.105*Math.cos(a),height*.59+.075*Math.sin(a),z+.1,.084);
    }
    dot('#da7776',x,height*.52,z+.16,.065);
  }

  function lightString(a,b,height) {
    const [ax,az] = sitePoint(...a);
    const [bx,bz] = sitePoint(...b);
    post(ax,az,height);
    post(bx,bz,height);
    const segments = Math.ceil(Math.hypot(bx-ax,bz-az)*6);
    const hang = t => height-.46*Math.sin(t*Math.PI);
    for (let i=0;i<segments;i++) {
      const t=i/segments;
      const next=(i+1)/segments;
      const u=(t+next)/2;
      const x=ax+(bx-ax)*u;
      const z=az+(bz-az)*u;
      const y=hang(u);
      block(evergreen,x,y,z,.048,.054,
        Math.hypot(bx-ax,bz-az)/segments+.031,Math.atan2(bx-ax,bz-az));
      if (i%2===0) dot(bulbs[(i/2)%bulbs.length],x,y-.075,z,.097,true);
    }
  }

  lightString([488,353],[547,472],2.86);
  lightString([822,324],[932,348],2.83);
  lightString([880,445],[965,464],2.77);
  lightString([210,672],[300,708],2.55);

  function marketStall(px,py,color,yaw) {
    const [x,z] = sitePoint(px,py);
    const c=Math.cos(yaw),s=Math.sin(yaw);
    function detail(shade,u,y,v,w,h,d,lit=false) {
      block(shade,x+c*u+s*v,y,z-s*u+c*v,w,h,d,yaw,lit);
    }
    detail('#775246',0,.35,0,1.23,.53,.64);
    detail('#d1a275',0,.67,.01,1.30,.12,.68);
    for (const side of [-1,1]) {
      detail('#745349',side*.55,1.03,-.24,.094,.86,.094);
      detail('#745349',side*.55,1.03,.24,.094,.86,.094);
    }
    for (let stripe=-3;stripe<=3;stripe++) {
      detail(stripe%2 ? cream : color,stripe*.19,1.48,0,.195,.115,.79);
      detail(stripe%2 ? cream : color,stripe*.19,1.40,.37,.195,.10,.115);
      detail(evergreen,stripe*.188,1.31,.38,.165,.032,.05);
      if (stripe%2===0) detail(brass,stripe*.19,1.27,.42,.079,.085,.06,true);
    }
    for (const side of [-1,1]) {
      detail(side>0?'#7e994f':'#ca6a60',side*.27,.76,.11,.17,.13,.15);
      detail('#f4d7a3',side*.27,.83,.11,.19,.025,.16);
    }
  }
  marketStall(567,355,red,.15);
  marketStall(624,324,'#427259',.08);
  marketStall(928,393,red,-1.18);

  for (const [px,py] of [[566,461],[867,365]]) {
    const [x,z] = sitePoint(px,py);
    dot('#e4e9ef',x,.31,z,.31);
    dot('#edf0f4',x,.67,z,.235);
    dot('#f3f4f5',x,.98,z,.171);
    block('#983f4e',x,.84,z,.29,.073,.24,.25);
    block('#983f4e',x+.12,.72,z+.10,.078,.22,.059,.13);
    dot('#413845',x-.057,1.02,z+.154,.023);
    dot('#413845',x+.057,1.02,z+.154,.023);
    dot('#da8556',x,.966,z+.166,.042);
  }
}
