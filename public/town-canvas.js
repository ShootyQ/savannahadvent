import * as THREE from './vendor/three.module.min.js';

// Keep the same world, camera and hit testing on devices without WebGL.
export function canvasRenderer() {
  const domElement = document.createElement('canvas');
  const context = domElement.getContext('2d', {alpha:false});
  if (!context) throw new Error('Canvas is unavailable');
  let width = 0;
  let height = 0;
  let faces;

  function projectScene(scene, camera) {
    const view = camera.matrixWorldInverse;
    const transform = new THREE.Matrix4();
    const point = new THREE.Vector3();
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    const normal = new THREE.Vector3();
    const light = new THREE.Vector3(-.35,.7,.55).normalize();
    const color = new THREE.Color();
    const vertex = new THREE.Color();
    const polygons = [];
    scene.traverse(mesh => {
      if (!mesh.isInstancedMesh) return;
      const position = mesh.geometry.attributes.position;
      const indices = mesh.geometry.index;
      const colors = mesh.geometry.attributes.color;
      const count = indices?.count ?? position.count;
      for (let instance = 0; instance < mesh.count; instance++) {
        mesh.getMatrixAt(instance,transform);
        const elevation = transform.elements[13];
        const groundLayer = elevation <= .19 ? elevation : 1;
        transform.premultiply(view);
        const points = Array.from({length:position.count}, (_, index) =>
          point.fromBufferAttribute(position,index).applyMatrix4(transform).clone()
        );
        for (let index = 0; index < count; index += 3) {
          const i = indices ? indices.getX(index) : index;
          const j = indices ? indices.getX(index+1) : index+1;
          const k = indices ? indices.getX(index+2) : index+2;
          const p = points[i], q = points[j], r = points[k];
          normal.crossVectors(a.subVectors(q,p),b.subVectors(r,p)).normalize();
          if (normal.z < .0001) continue;
          const brightness = mesh.material.isMeshBasicMaterial ? 1.12 : .55 + .47*Math.max(0,normal.dot(light));
          color.copy(mesh.material.color);
          if (colors) {
            vertex.setRGB(
              (colors.getX(i)+colors.getX(j)+colors.getX(k))/3,
              (colors.getY(i)+colors.getY(j)+colors.getY(k))/3,
              (colors.getZ(i)+colors.getZ(j)+colors.getZ(k))/3
            );
            color.multiply(vertex);
          } else color.multiplyScalar(brightness);
          const fill = '#' + color.getHexString();
          polygons.push({p,q,r,fill,groundLayer,z:(p.z+q.z+r.z)/3});
        }
      }
    });
    polygons.sort((a,b) => a.groundLayer-b.groundLayer || a.z-b.z);
    return {polygons,origin:point.set(0,0,0).applyMatrix4(view).clone()};
  }

  return {
    domElement,
    setSize(w,h) {
      width = w;
      height = h;
      const pixelRatio = Math.min(devicePixelRatio,1.5);
      domElement.width = Math.round(w*pixelRatio);
      domElement.height = Math.round(h*pixelRatio);
      context.setTransform(pixelRatio,0,0,pixelRatio,0,0);
    },
    render(scene,camera) {
      if (!width || !height) return;
      if (!faces) faces = projectScene(scene,camera);
      const origin = new THREE.Vector3().applyMatrix4(camera.matrixWorldInverse).sub(faces.origin);
      const scale = height*camera.zoom/(camera.top-camera.bottom);
      const x = width/2 + origin.x*scale;
      const y = height/2 - origin.y*scale;
      context.fillStyle = '#151e32';
      context.fillRect(0,0,width,height);
      for (const {p,q,r,fill} of faces.polygons) {
        const px = x+p.x*scale, qx = x+q.x*scale, rx = x+r.x*scale;
        const py = y-p.y*scale, qy = y-q.y*scale, ry = y-r.y*scale;
        if (Math.max(px,qx,rx)<0 || Math.min(px,qx,rx)>width ||
            Math.max(py,qy,ry)<0 || Math.min(py,qy,ry)>height) continue;
        context.beginPath();
        context.moveTo(px,py);
        context.lineTo(qx,qy);
        context.lineTo(rx,ry);
        context.closePath();
        context.fillStyle = fill;
        context.strokeStyle = fill;
        context.lineWidth = .6;
        context.fill();
        context.stroke();
      }
      const marker = scene.children.find(object => object.name === 'selection');
      if (marker?.visible) {
        const position = marker.position.clone().project(camera);
        context.beginPath();
        context.ellipse((position.x+1)*width/2,(1-position.y)*height/2,.73*scale,.45*scale,0,0,2*Math.PI);
        context.strokeStyle = '#ffdc9b';
        context.lineWidth = 2;
        context.stroke();
      }
    }
  };
}
