import * as THREE from './vendor/three.module.min.js';

// Keep the same world, camera and hit testing on devices without WebGL.
export function canvasRenderer() {
  const domElement = document.createElement('canvas');
  const context = domElement.getContext('2d', {alpha:false});
  if (!context) throw new Error('Canvas is unavailable');
  let width = 0;
  let height = 0;
  let faces;
  let ground;

  function createGround(geometry,matrix) {
    const {columns,rows} = geometry.userData.groundGrid;
    const image = document.createElement('canvas');
    image.width = columns;
    image.height = rows;
    const imageContext = image.getContext('2d');
    const pixels = imageContext.createImageData(columns,rows);
    const colors = geometry.attributes.color;
    const rgb = new THREE.Color();
    for (let i=0;i<colors.count;i++) {
      rgb.fromBufferAttribute(colors,i).convertLinearToSRGB();
      pixels.data.set([255*rgb.r,255*rgb.g,255*rgb.b,255],i*4);
    }
    imageContext.putImageData(pixels,0,0);
    const locations = [0,columns-1,columns*(rows-1)].map(index =>
      new THREE.Vector3().fromBufferAttribute(geometry.attributes.position,index).applyMatrix4(matrix)
    );
    return {image,locations};
  }

  function drawGround(camera) {
    if (!ground) return;
    const [origin,x,z] = ground.locations.map(world => {
      const screen = world.clone().project(camera);
      return [(screen.x+1)*width/2,(1-screen.y)*height/2];
    });
    const {image} = ground;
    context.save();
    context.transform(
      (x[0]-origin[0])/image.width,(x[1]-origin[1])/image.width,
      (z[0]-origin[0])/image.height,(z[1]-origin[1])/image.height,
      origin[0],origin[1]
    );
    context.drawImage(image,0,0);
    context.restore();
  }

  function projectScene(scene, camera) {
    const view = camera.matrixWorldInverse;
    const transform = new THREE.Matrix4();
    const point = new THREE.Vector3();
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    const normal = new THREE.Vector3();
    const light = new THREE.Vector3(-.35,.7,.55).normalize();
    const color = new THREE.Color();
    const polygons = [];
    const tint = new THREE.Color();
    scene.traverse(mesh => {
      if (!mesh.isInstancedMesh) return;
      const position = mesh.geometry.attributes.position;
      const indices = mesh.geometry.index;
      if (mesh.geometry.userData.groundGrid) {
        mesh.getMatrixAt(0,transform);
        ground = createGround(mesh.geometry,transform);
        return;
      }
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
            tint.setRGB((colors.getX(i)+colors.getX(j)+colors.getX(k))/3,
              (colors.getY(i)+colors.getY(j)+colors.getY(k))/3,
              (colors.getZ(i)+colors.getZ(j)+colors.getZ(k))/3);
            color.multiply(tint);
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
      drawGround(camera);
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
        const vertices = marker.geometry.attributes.position;
        const position = new THREE.Vector3();
        context.beginPath();
        for (let i=0;i<vertices.count;i++) {
          position.fromBufferAttribute(vertices,i).applyMatrix4(marker.matrixWorld).project(camera);
          const x = (position.x+1)*width/2;
          const y = (1-position.y)*height/2;
          if (i%2) context.lineTo(x,y);
          else context.moveTo(x,y);
        }
        context.strokeStyle = '#ffdc9b';
        context.lineWidth = 2;
        context.stroke();
      }
    }
  };
}
