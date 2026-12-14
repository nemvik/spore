import * as THREE from 'three';

type Point = [number, number, number];
type Section = [number, number, number, number];

/** Hard-surface panels without extra materials/draws for individual ribs.
 * Each section gives longitudinal position, half-width, height and sweep.
 * Both solar arrays are the same loft as the hull, aligned spanwise. */
export function airframe(paint: string, side: -1 | 0 | 1) {
  const jade = new THREE.Color(paint);
  const dark = new THREE.Color('#243945'), graphite = new THREE.Color('#527481');
  const brass = new THREE.Color('#ffb473'), ivory = new THREE.Color('#e9e9d8');
  const cyan = new THREE.Color('#99fff5');
  const sections: Section[] = side ? [
    [-.94,1.08,.22,-.31], [-.72,1.15,.22,-.24], [-.68,1.13,.207,-.21],
    [-.57,1.07,.20,-.16], [.00,.87,.19,.16], [.05,.87,.19,.19],
    [.76,.63,.14,.76], [.82,.61,.135,.82], [1.65,.23,.09,1.69], [1.9,.05,.04,2.1],
  ] : [
    [-1.46,.04,.055,.07],[-1.24,.32,.23,.06],[-.65,.62,.49,.005],[-.60,.65,.49,0],
    [-.1,.89,.65,0],[.01,.875,.635,0],[.08,.92,.59,0],[.62,.75,.49,0],
    [.68,.73,.47,0],[.74,.61,.39,0],[.93,.44,.37,0],[1,.34,.29,0],
  ];
  const contour = [[-1,0],[-.81,.63],[-.64,.72],[-.56,.81],[-.35,.93],[0,1],
    [.35,.93],[.56,.81],[.64,.72],[.81,.63],[1,0],[.58,-.78],[-.58,-.78]];
  const section = ([s,w,h,b]: Section) => contour.map(([u,v]):Point => side
    ? [s*side, h*v + .13*s + .32*Math.max(0,s-.9), w*u+b]
    : [w*u,h*v+b,s]);
  const points:number[] = [], colors:number[] = [];
  const face = (a:Point,b:Point,c:Point,color:THREE.Color) => {
    points.push(...a,...b,...c);
    for(let i=0;i<3;i++) colors.push(color.r,color.g,color.b);
  };
  const strips = sections.map(section);
  for (let i=1;i<strips.length;i++) {
    const near=strips[i-1], far=strips[i];
    for (let j=0;j<contour.length;j++) {
      const k=(j+1)%contour.length;
      let c = j>9 ? graphite : j===0 || j===9 ? dark : j===1 || j===8 ? brass : jade;
      if (j===4 || j===5) c = side ? (i%2 ? graphite : dark) : jade;
      if (side && (j===3 || j===6)) c = graphite;
      if (side ? i===2 || i===5 || i===7 : i===3 || i===5 || i===8 || i===10) c = j>9 ? dark : brass;
      if (j===2 || j===7) c=i>5 ? cyan : ivory;
      if (i===strips.length-1) c = j%2 ? brass : dark;
      face(near[j],far[j],far[k],c); face(near[j],far[k],near[k],c);
    }
  }
  for(const cap of [strips[0],strips.at(-1)!]) {
    for(let i=2;i<cap.length;i++) face(cap[0],cap[i-1],cap[i],dark);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  const coat = new THREE.MeshStandardMaterial({vertexColors:true,metalness:.28,roughness:.23,side:THREE.DoubleSide});
  coat.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      float edge = 1.-max(0.,dot(normal,normalize(vViewPosition)));
      vec3 sampleDir = reflect(-normalize(vViewPosition),normal);
      outgoingLight += vec3(.12,.38,.48)*edge*edge + vec3(.22,.15,.082)*smoothstep(.46,.79,sampleDir.x);
      #include <opaque_fragment>`);
  };
  return new THREE.Mesh(geo,coat);
}
