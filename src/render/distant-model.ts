import * as THREE from 'three';

/** Bake the saved body, including fitted parts, into one mesh for a distant
 * camera. Cluster within each part only, so a black pupil cannot fuse with
 * the head or a tiny, brightly coloured antenna with its neighbour. */
export function distantBody(model:THREE.Object3D, cell=.095) {
  model.updateWorldMatrix(true,true);
  const inverse=model.matrixWorld.clone().invert();
  const relative=new THREE.Matrix4(), normalMatrix=new THREE.Matrix3();
  const point=new THREE.Vector3(), normal=new THREE.Vector3();
  const pigment=new THREE.Color();
  const xyz:number[]=[], normals:number[]=[], rgb:number[]=[], indices:number[]=[];
  const clusters=new Map<number,number>();
  model.traverseVisible(node=>{
    if(!(node instanceof THREE.Mesh) || Array.isArray(node.material))return;
    const material=node.material as THREE.MeshStandardMaterial;
    if(material.wireframe||!material.visible||material.opacity<.25)return;
    const g=node.geometry as THREE.BufferGeometry;
    const position=g.getAttribute('position'),colour=g.getAttribute('color'),n=g.getAttribute('normal');
    if(!position || !n)return;
    relative.multiplyMatrices(inverse,node.matrixWorld);
    normalMatrix.getNormalMatrix(relative);
    const lookup=new Uint32Array(position.count);
    clusters.clear();
    const step=node.parent?.name==='creature-eye' ? cell*.3 : cell;
    for(let i=0;i<position.count;i++){
      point.fromBufferAttribute(position,i).applyMatrix4(relative);
      const key=Math.round(point.x/step)+2048*(Math.round(point.y/step)+2048*Math.round(point.z/step));
      const seen=clusters.get(key);
      if(seen!==undefined){lookup[i]=seen;continue;}
      const index=xyz.length/3;
      lookup[i]=index;clusters.set(key,index);
      normal.fromBufferAttribute(n,i).applyNormalMatrix(normalMatrix);
      xyz.push(point.x,point.y,point.z);normals.push(normal.x,normal.y,normal.z);
      pigment.copy(material.color);
      if(material.vertexColors&&colour){
        pigment.r*=colour.getX(i);pigment.g*=colour.getY(i);pigment.b*=colour.getZ(i);
      }
      if(material.emissive){
        const glow=material.emissiveIntensity*.55;
        pigment.r+=material.emissive.r*glow;pigment.g+=material.emissive.g*glow;pigment.b+=material.emissive.b*glow;
      }
      rgb.push(pigment.r,pigment.g,pigment.b);
    }
    const ids=g.index?.array;
    for(let i=0;i<(ids?.length??position.count);i+=3){
      const a=lookup[ids?ids[i]:i],b=lookup[ids?ids[i+1]:i+1],c=lookup[ids?ids[i+2]:i+2];
      if(a!==b&&b!==c&&c!==a)indices.push(a,b,c);
    }
  });
  const result=new THREE.BufferGeometry();
  result.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  result.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  result.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
  result.setIndex(indices);
  return result;
}

export function distantMesh(geometry:THREE.BufferGeometry){
  const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({
    vertexColors:true,side:THREE.DoubleSide,roughness:.58,metalness:.06,
  }));
  mesh.name='distant-body';
  mesh.raycast=()=>{};
  return mesh;
}
