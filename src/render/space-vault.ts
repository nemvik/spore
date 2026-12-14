import * as THREE from 'three';

/**
 * Distant emission nebula and the parent star. Bake the expensive part once
 * in angular coordinates, not in every pixel of every frame. In Three's
 * sphere UVs, the pilot looks down -Z at u=.75. Keep the poles and seam clear.
 */
let vault: Uint8Array | undefined;
export function skyVault(field: Uint8Array) {
  const width = 1536, height = width / 2;
  if (!vault) {
    vault = new Uint8Array(width * height * 4);
    const sample = (x: number, y: number) => {
      const i = Math.floor(x), j = Math.floor(y);
      const a = i & 255, b = (i + 1) & 255, c = (j & 255) * 256, d = ((j + 1) & 255) * 256;
      const u = x - i, v = y - j;
      return ((field[a+c] * (1-u) + field[b+c]*u)*(1-v) + (field[a+d]*(1-u) + field[b+d]*u)*v) / 255;
    };
    for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) {
      const x = .75 - i / width, y = j / height - .325;
      const u = x * 1050, v = y * 650;
      const curl = sample(u*.24,v*.42);
      const turbulence = sample(u*.94 + curl*52, v*.85 - curl*28);
      const silk = sample(u*2.7, v*3.1 + 8*turbulence);
      const gas = .5*curl + .33*turbulence + .17*silk;
      const lane = (y - .045 - x*.8) * 8 + (gas-.5)*1.6;
      const density = Math.max(0, gas*2.8-.57) / (1 + 5.2*lane*lane);
      const veil = Math.max(.03, 1-.95 / (1 + 135*(lane+.16)**2));
      const haze = density * veil, warm = Math.min(1, Math.max(0, (turbulence-.38)*2.8));
      const fade = Math.min(1, (i+1)/96, (width-i)/96, j/160, (height-j)/160);
      const dust = (silk-.5)*14, k = (j*width+i)*4;
      vault[k] = Math.max(0, 4 + fade * (dust + haze*(26+98*warm) + gas*10));
      vault[k+1] = Math.max(0, 9 + fade * (dust + haze*(106-44*warm) + gas*10));
      vault[k+2] = Math.max(0, 24 + fade * (dust + haze*(132-40*warm) + gas*19));
      vault[k+3] = 255;
    }
  }
  const map = new THREE.DataTexture(vault,width,height);
  map.minFilter = map.magFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  return map;
}

/** One coronal sprite in the sky dome. The globe can occult it naturally. */
export function corona() {
  const sun = new THREE.Mesh(new THREE.PlaneGeometry(340,340),new THREE.ShaderMaterial({
    transparent:true, depthWrite:false, blending:THREE.AdditiveBlending,
    vertexShader:`
      varying vec2 offset;
      void main(){
        offset=uv*2.-1.;
        vec4 center=modelViewMatrix*vec4(0.,0.,0.,1.);
        gl_Position=projectionMatrix*(center+vec4(position.xy,0.,0.));
      }`,
    fragmentShader:`
      varying vec2 offset;
      void main(){
        float r=length(offset);
        float core=1.-smoothstep(.078,.087,r);
        float halo=.020/(.008+r*r);
        float flare=.005/(.003+abs(offset.y))*max(0.,1.-r);
        vec3 radiance=vec3(1.,.51,.19)*(halo+flare)+vec3(1.,.96,.79)*core;
        gl_FragColor=vec4(radiance,1.-smoothstep(.48,1.,r));
      }`
  }));
  sun.position.set(.176,-.352,-.92).normalize().multiplyScalar(448);
  sun.renderOrder = 1;
  return sun;
}
