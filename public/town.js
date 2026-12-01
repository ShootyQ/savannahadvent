import * as THREE from './vendor/three.module.min.js';
import {canvasRenderer} from './town-canvas.js?v=21';
import {places, townWidth, townDepth} from './town-layout.js?v=20';
import {buildTown} from './town-scene.js?v=20';
import {reveal,todayDoor} from './app.js?v=24';
import {makeSnow} from './snowfall.js?v=11';

const sceneHost = document.getElementById('scene');
const menu = document.getElementById('places');
const label = document.getElementById('building-label');
const title = document.getElementById('building-name');
makeSnow(document.querySelector('.snow'),232);
const pin = document.getElementById('door-pin');
const masthead = document.querySelector('.masthead');
const guide = document.querySelector('.guide');
const tools = document.querySelector('.tools');
const dock = document.querySelector('.map-dock');
const compact = window.matchMedia('(max-width:900px),(max-height:500px)');
const landscape = window.matchMedia('(min-width:600px) and (max-height:500px)');
const controls = [...masthead.children,guide,tools,...dock.children];
function openToday() {
  const door = todayDoor();
  if (door) reveal(door.day);
}
pin.addEventListener('click',openToday);
let selectBuilding = () => {};
let clearBuilding = () => {};
let selectedFrom = menu;
places.map((place,index) => ({...place,index}))
  .filter(({name,type}) => type !== 'rowhouse' && !name.startsWith('Cottage '))
  .sort((a,b) => a.name.localeCompare(b.name))
  .forEach(({name,index}) => menu.add(new Option(name,String(index))));
menu.addEventListener('change', () => {
  if (!menu.value) {
    label.hidden = true;
    clearBuilding();
    return;
  }
  selectedFrom = menu;
  showBuilding(Number(menu.value));
  selectBuilding(Number(menu.value));
});
document.getElementById('clear').addEventListener('click', () => {
  label.hidden = true;
  menu.value = '';
  clearBuilding();
  selectedFrom.focus({preventScroll:true});
});

function showBuilding(index) {
  menu.value = String(index);
  if (menu.selectedIndex < 0) menu.value = '';
  title.textContent = places[index].name;
  label.hidden = false;
}

function startScene() {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({antialias:true,alpha:false});
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));
    renderer.setClearColor('#151e32');
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
  } catch {
    renderer = canvasRenderer();
  }
  sceneHost.append(renderer.domElement);
  sceneHost.classList.add('ready');
  renderer.domElement.setAttribute('aria-hidden','true');

  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#dbe8ff','#7c6882',1.68));
  const moon = new THREE.DirectionalLight('#a4c0fa',1.72);
  moon.position.set(-13,20,-4);
  scene.add(moon);
  const street = new THREE.DirectionalLight('#ffc286',.88);
  street.position.set(5,7,12);
  scene.add(street);
  const buildings = buildTown(scene);
  const markerGeometry = new THREE.BufferGeometry().setFromPoints([
    [-.33,-.5],[-.5,-.5],[-.5,-.5],[-.5,-.33],
    [.33,-.5],[.5,-.5],[.5,-.5],[.5,-.33],
    [-.33,.5],[-.5,.5],[-.5,.5],[-.5,.33],
    [.33,.5],[.5,.5],[.5,.5],[.5,.33]
  ].map(([x,z]) => new THREE.Vector3(x,0,z)));
  const marker = new THREE.LineSegments(markerGeometry,
    new THREE.LineBasicMaterial({color:'#ffdc9b',toneMapped:false}));
  marker.name = 'selection';
  marker.visible = false;
  scene.add(marker);

  const camera = new THREE.OrthographicCamera(-1,1,1,-1,.1,460);
  const target = new THREE.Vector3();
  const offset = new THREE.Vector3(42,76,96);
  const lowerLimit = new THREE.Vector3(-townWidth/2-9,0,-townDepth/2-9);
  const upperLimit = new THREE.Vector3(townWidth/2+24,0,townDepth/2+29);
  const ray = new THREE.Raycaster();
  const ground = new THREE.Plane(new THREE.Vector3(0,1,0),0);
  const pointers = new Map();
  let moved = false;
  let pendingRender = 0;
  let framedBuilding = null;

  function render() {
    renderer.render(scene,camera);
  }

  function requestRender() {
    if (pendingRender) return;
    pendingRender = requestAnimationFrame(() => {
      pendingRender = 0;
      render();
    });
  }

  function project(x,y,z,rect) {
    const screen = new THREE.Vector3(x,y,z).project(camera);
    return {
      x:rect.left+(screen.x+1)*rect.width/2,
      y:rect.top+(1-screen.y)*rect.height/2
    };
  }

  function positionDoorPin() {
    const door = todayDoor();
    const hit = door && buildings[door.index]?.userData;
    if (!hit) {
      pin.hidden = true;
      return;
    }
    const rect = sceneHost.getBoundingClientRect();
    const point = project(hit.x,hit.height+.15,hit.z,rect);
    const size = parseFloat(getComputedStyle(pin).width) || 48;
    const left = point.x-size/2;
    const right = point.x+size/2;
    const top = point.y-size;
    const bottom = point.y;
    pin.hidden = left<rect.left || right>rect.right || top<rect.top || bottom>rect.bottom ||
      controls.some(control => {
        if (control.hidden) return false;
        const clip = control.getBoundingClientRect();
        return clip.width && clip.height && left<clip.right && right>clip.left &&
          top<clip.bottom && bottom>clip.top;
      });
    pin.style.left = point.x-rect.left+'px';
    pin.style.top = point.y-rect.top+'px';
  }

  function updateCamera() {
    camera.position.copy(target).add(offset);
    camera.lookAt(target);
    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();
  }

  function placeCamera() {
    updateCamera();
    positionDoorPin();
    requestRender();
  }

  function frameBuilding() {
    const {hit,zoom,isDoor} = framedBuilding;
    const {x,z,height,index} = hit;
    const {width,depth,scale} = places[index];
    const rect = sceneHost.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const boundary = compact.matches ? [masthead,guide,tools] : [masthead];
    let top = Math.max(...boundary.map(control=>control.getBoundingClientRect().bottom))+8;
    let bottom = dock.getBoundingClientRect().top-8;
    let left = rect.left+12;
    let right = rect.right-12;
    if (landscape.matches) {
      // The short layout leaves a vertical strip between the finder and the calendar.
      const rightControls = [...dock.children].filter(control=>control !== label && control.offsetHeight);
      left = Math.max(guide.getBoundingClientRect().right,label.getBoundingClientRect().right)+10;
      right = Math.min(right,...rightControls.map(control=>control.getBoundingClientRect().left-10));
      top = masthead.getBoundingClientRect().bottom+8;
      bottom = rect.bottom-12;
    }
    const pinRoom = isDoor ? parseFloat(getComputedStyle(pin).width) || 48 : 0;
    const availableHeight = Math.max(24,bottom-top-pinRoom);
    const availableWidth = Math.max(24,right-left);
    const groundSpan = Math.hypot(width,depth)*scale;
    const fitHeight = availableHeight*(camera.top-camera.bottom)/(rect.height*(height+groundSpan));
    const fitWidth = availableWidth*(camera.right-camera.left)/(rect.width*groundSpan);
    camera.zoom = Math.max(.68,Math.min(zoom,fitHeight,fitWidth));
    target.set(x,0,z);
    updateCamera();
    const modelCenter = project(x,height/2,z,rect);
    const projectedGround = groundAt(modelCenter.x,modelCenter.y);
    const desiredGround = groundAt((left+right)/2,
      Math.min(rect.bottom-12,(top+pinRoom+bottom)/2));
    if (projectedGround && desiredGround) {
      target.add(projectedGround.sub(desiredGround)).clamp(lowerLimit,upperLimit);
    }
    placeCamera();
  }

  let framedDoor = null;
  function frameNewDoor() {
    const door = todayDoor();
    if (!door || door.day === framedDoor) {
      positionDoorPin();
      return;
    }
    const hit = buildings[door.index]?.userData;
    if (!hit) return;
    framedDoor = door.day;
    label.hidden = true;
    menu.value = '';
    clearBuilding();
    framedBuilding = {hit,zoom:1.65,isDoor:true};
    frameBuilding();
  }
  document.addEventListener('advent-state',frameNewDoor);

  function resize() {
    const {clientWidth:width,clientHeight:height} = sceneHost;
    if (!width || !height) return;
    const aspect = width / height;
    const span = Math.max(26,47/aspect);
    camera.left = -span*aspect;
    camera.right = span*aspect;
    camera.top = span;
    camera.bottom = -span;
    renderer.setSize(width,height,false);
    if (framedBuilding) frameBuilding();
    else placeCamera();
  }

  function point(clientX,clientY) {
    const rect = sceneHost.getBoundingClientRect();
    return new THREE.Vector2(2*(clientX-rect.left)/rect.width-1,1-2*(clientY-rect.top)/rect.height);
  }

  function groundAt(clientX,clientY) {
    ray.setFromCamera(point(clientX,clientY),camera);
    return ray.ray.intersectPlane(ground,new THREE.Vector3());
  }

  function pan(from,to) {
    framedBuilding = null;
    const start = groundAt(from.x,from.y);
    const end = groundAt(to.x,to.y);
    if (start && end) {
      target.add(start.sub(end)).clamp(lowerLimit,upperLimit);
      placeCamera();
    }
  }

  function zoom(scale,x,y) {
    framedBuilding = null;
    const rect = sceneHost.getBoundingClientRect();
    const atX = x ?? rect.left+rect.width/2;
    const atY = y ?? rect.top+rect.height/2;
    const start = groundAt(atX,atY);
    camera.zoom = THREE.MathUtils.clamp(camera.zoom*scale,.68,7);
    placeCamera();
    const end = groundAt(atX,atY);
    if (start && end) {
      target.add(start.sub(end)).clamp(lowerLimit,upperLimit);
      placeCamera();
    }
  }

  function reset() {
    framedBuilding = null;
    target.set(0,0,0);
    camera.zoom = 1;
    placeCamera();
  }

  function identify(hit) {
    showBuilding(hit.index);
    positionDoorPin();
    const {width,depth,scale,angle,type} = places[hit.index];
    const padding = type === 'advent' ? .88 : .30;
    marker.position.set(hit.x,.13,hit.z);
    marker.rotation.y = angle;
    marker.scale.set((width+padding)*scale,1,(depth+padding)*scale);
    marker.updateMatrixWorld();
    marker.visible = true;
    sceneHost.setAttribute('data-selected',hit.name);
    requestRender();
  }

  selectBuilding = index => {
    const hit = buildings[index].userData;
    identify(hit);
    framedBuilding = {hit,zoom:compact.matches ? 2.4 : 3,isDoor:false};
    frameBuilding();
  };
  clearBuilding = () => {
    if (!framedBuilding?.isDoor) framedBuilding = null;
    marker.visible = false;
    sceneHost.removeAttribute('data-selected');
    positionDoorPin();
    requestRender();
  };

  sceneHost.addEventListener('pointerdown', event => {
    if (event.button !== 0 || pointers.size >= 2) return;
    if (!pointers.size) moved = false;
    else moved = true;
    pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
    sceneHost.setPointerCapture(event.pointerId);
  });
  sceneHost.addEventListener('pointermove', event => {
    const from = pointers.get(event.pointerId);
    if (!from) return;
    const to = {x:event.clientX,y:event.clientY};
    if (pointers.size === 2) {
      const other = [...pointers.entries()].find(([id]) => id !== event.pointerId)[1];
      const start = {x:(from.x+other.x)/2,y:(from.y+other.y)/2};
      const end = {x:(to.x+other.x)/2,y:(to.y+other.y)/2};
      pan(start,end);
      const previous = Math.hypot(from.x-other.x,from.y-other.y);
      if (previous > 4) zoom(Math.hypot(to.x-other.x,to.y-other.y)/previous,end.x,end.y);
    } else {
      if (!moved && Math.hypot(to.x-from.x,to.y-from.y) < 5) return;
      moved = true;
      pan(from,to);
    }
    pointers.set(event.pointerId,to);
    sceneHost.classList.add('dragging');
  });
  function finish(event) {
    if (!pointers.has(event.pointerId)) return;
    pointers.delete(event.pointerId);
    if (!pointers.size) sceneHost.classList.remove('dragging');
    if (event.type !== 'pointerup' || moved) return;
    ray.setFromCamera(point(event.clientX,event.clientY),camera);
    const hit = ray.intersectObjects(buildings,false)[0];
    if (!hit) return;
    if (hit.object.userData.index === todayDoor()?.index) openToday();
    else {
      framedBuilding = null;
      selectedFrom = sceneHost;
      identify(hit.object.userData);
    }
  }
  sceneHost.addEventListener('pointerup',finish);
  sceneHost.addEventListener('pointercancel',finish);
  sceneHost.addEventListener('lostpointercapture',finish);
  sceneHost.addEventListener('wheel',event => {
    event.preventDefault();
    const units = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? sceneHost.clientHeight : 1;
    zoom(Math.exp(-event.deltaY*units*.0015),event.clientX,event.clientY);
  },{passive:false});
  sceneHost.addEventListener('keydown',event => {
    const direction = {ArrowLeft:[45,0],ArrowRight:[-45,0],ArrowUp:[0,45],ArrowDown:[0,-45]}[event.key];
    if (direction) {
      const rect = sceneHost.getBoundingClientRect();
      const center = {x:rect.left+rect.width/2,y:rect.top+rect.height/2};
      pan(center,{x:center.x+direction[0],y:center.y+direction[1]});
    } else if (event.key === '+' || event.key === '=') zoom(1.25);
    else if (event.key === '-') zoom(.8);
    else if (event.key === 'Home') reset();
    else return;
    event.preventDefault();
  });
  document.getElementById('zoom-in').addEventListener('click',() => zoom(1.25));
  document.getElementById('zoom-out').addEventListener('click',() => zoom(.8));
  document.getElementById('reset').addEventListener('click',reset);
  new ResizeObserver(resize).observe(sceneHost);
  const controlsObserver = new ResizeObserver(() => {
    if (framedBuilding) frameBuilding();
    else positionDoorPin();
  });
  for (const control of [masthead,guide,tools,dock]) controlsObserver.observe(control);

  resize();
  frameNewDoor();

}

try {
  startScene();
} catch (error) {
  console.warn('3D rendering unavailable',error);
  document.querySelector('.tools').hidden = true;
  document.getElementById('hint').textContent = '3D is unavailable on this device. Choose a building to see its name.';
}
