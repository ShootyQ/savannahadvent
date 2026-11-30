import assert from 'node:assert/strict';
import test from 'node:test';
import {Scene,Vector3} from '../public/vendor/three.module.min.js';
import {buildTown} from '../public/town-scene.js';

// Use the same transformed model parts and paved triangles that both renderers see.
const scene = new Scene();
const parts = new Map();
function polygon(points) {
  const xs = points.map(point => point.x);
  const zs = points.map(point => point.z);
  const bounds = [Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs)];
  const axes = points.map((point,i) => {
    const next = points[(i+1)%points.length];
    const dx = next.x-point.x;
    const dz = next.z-point.z;
    return {x:-dz,z:dx};
  });
  return {points,bounds,axes};
}
const minimumGap = .015;
function boundsOverlap([al,ar,at,ab],[bl,br,bt,bb]) {
  return ar>bl-minimumGap && br>al-minimumGap && ab>bt-minimumGap && bb>at-minimumGap;
}
function footprintBounds(shapes) {
  return [Math.min(...shapes.map(shape=>shape.bounds[0])),Math.max(...shapes.map(shape=>shape.bounds[1])),
    Math.min(...shapes.map(shape=>shape.bounds[2])),Math.max(...shapes.map(shape=>shape.bounds[3]))];
}
function overlaps(a,b) {
  if (!boundsOverlap(a.bounds,b.bounds)) return false;
  return [...a.axes,...b.axes].every(({x,z})=>{
    const magnitude = Math.hypot(x,z);
    if (!magnitude) return true;
    const project = p => (p.x*x+p.z*z)/magnitude;
    const ap = a.points.map(project);
    const bp = b.points.map(project);
    return Math.max(...ap)>Math.min(...bp)-minimumGap && Math.max(...bp)>Math.min(...ap)-minimumGap;
  });
}
buildTown(scene,(name,geometry,matrix)=>{
  if (!geometry.boundingBox) geometry.computeBoundingBox();
  const {min,max} = geometry.boundingBox;
  if (min.x === max.x || min.z === max.z) return;
  const points = [[min.x,min.z],[max.x,min.z],[max.x,max.z],[min.x,max.z]].map(([x,z])=>
    new Vector3(x,0,z).applyMatrix4(matrix));
  const part = polygon(points);
  if (!parts.has(name)) parts.set(name,[]);
  parts.get(name).push(part);
});

const surfaces = [];
for (const mesh of scene.children) {
  const geometry = mesh.geometry;
  const name = geometry?.userData.surface;
  if (!name || name === 'sidewalk') continue;
  const positions = geometry.attributes.position;
  const indices = geometry.index;
  const triangles = [];
  for (let i=0;i<indices.count;i+=3) {
    triangles.push(polygon([0,1,2].map(offset =>
      new Vector3().fromBufferAttribute(positions,indices.getX(i+offset)))));
  }
  const bounds = footprintBounds(triangles);
  surfaces.push({name,triangles,bounds});
}

const buildings = [...parts].map(([name,boxes])=>({name,boxes,bounds:footprintBounds(boxes)}));

test('building models clear the roads, rails and river', () => {
  const collisions = [];
  for (const {name,boxes,bounds} of buildings) {
    for (const {name:surface,triangles,bounds:surfaceBounds} of surfaces) {
      if (!boundsOverlap(bounds,surfaceBounds)) continue;
      const nearby = triangles.filter(triangle=>boundsOverlap(bounds,triangle.bounds));
      if (boxes.some(box=>nearby.some(triangle=>overlaps(box,triangle)))) {
        collisions.push(name + ' / ' + surface);
      }
    }
  }
  assert.deepEqual(collisions,[]);
});

test('separate building models have room between them', () => {
  const collisions = [];
  for (const [index,{name,boxes,bounds}] of buildings.entries()) {
    for (const {name:neighbor,boxes:neighborBoxes,bounds:neighborBounds} of buildings.slice(index+1)) {
      if (!boundsOverlap(bounds,neighborBounds)) continue;
      if (boxes.some(box=>neighborBoxes.some(other=>overlaps(box,other)))) {
        collisions.push(name + ' / ' + neighbor);
      }
    }
  }
  assert.deepEqual(collisions,[]);
});
