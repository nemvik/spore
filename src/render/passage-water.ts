import * as T from 'three';
import { groundHeight } from '../game/random';

const noise=`
float hash(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*.1031);
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y);
}
float ridges(vec2 p,float t){
 vec2 f=p+sin(p.yx*1.41+t)*.46+cos(p*2.83-t)*.24;
 return .55*noise(f)+.26*noise(2.4*f+.4*t)+.13*noise(5.2*f-.6*t)+.06*noise(13.5*f);
}`;
/** The underside of the open sea, or a shallow wave running up the actual
 * first beach. Zero is when the waterline crosses the centre of the lens. */
export function waterSurface(beach:boolean, low:boolean){
 const clock={value:0};
 const mat=new T.ShaderMaterial({
   side:beach?T.DoubleSide:T.BackSide,transparent:beach,depthWrite:!beach,
   uniforms:{clock,opacity:{value:1}},
   vertexShader:`
    varying vec3 p;
    varying float floorY;
    uniform float clock;
    void main(){
      p=position;floorY=position.y;
      float u=p.x*.91+p.z*.72+clock*3.4;
      float h=.13*sin(u)+.083*sin(u*1.77+p.z*1.8)+.06*sin(p.z*4.-clock*4.+p.x);
      ${beach?`
      float z=position.z;
      float d=(z-1.42+.51*(clock-1.24)-4.5*smoothstep(.84,2.63,clock)+.24*sin(p.x*1.5+clock*1.8)+.19*sin(p.x*3.1-clock*2.))*.41;
      p.y=position.y-.54*smoothstep(1.,4.7,abs(p.x))+clamp(d,-1.,.32+.98*(1.-smoothstep(-.14,.89,clock)))-smoothstep(1.68,3.29,clock)*.71+.45*h;`:`
      p.y=13.0+h;`}
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
   fragmentShader:`
    varying vec3 p;
    varying float floorY;
    uniform float clock;
    uniform float opacity;
    ${noise}
    void main(){
      vec3 eye=normalize(cameraPosition-p);
      float t=clock*1.37;
      vec2 uv=p.xz;
      float h=ridges(uv*vec2(.61,.85)+vec2(.21*t,.42*t),t*.48);
      float ripple=ridges(uv*vec2(.81,3.8)+vec2(h,t*.6),t);
      float ridge=h*.75+ripple*.25;
      float white=smoothstep(.57,.71,ridge);
      ${beach?`
      float depth=p.y-floorY;
      float dist=length(cameraPosition-p);
      float foamMask=1.-smoothstep(.0,.43,depth+.72*(ridge-.41));
      float shore=(1.-smoothstep(0.,.078,depth));
      float glint=smoothstep(.57,.66,ripple);
      float rim=pow(1.-clamp(eye.y,0.,1.),4.);
      vec3 color=mix(vec3(.015,.25,.31),vec3(.11,.64,.59),ridge);
      color=mix(color,vec3(.83,.94,.81),.26*rim+.17*white);
      color+=vec3(.98,.77,.39)*glint*pow(.5+.5*sin(p.z*3.+t),2.);
      float foam=clamp(foamMask*(.85*smoothstep(.28,.65,ripple)+.35)+shore,0.,1.);
      color=mix(color,vec3(.97,.98,.89),foam);
      color=mix(color,vec3(.86,.76,.55),smoothstep(8.,45.,dist));
      gl_FragColor=vec4(color,clamp(.24+.44*ridge+.3*depth+.52*foam+.1*rim,.0,.98)*smoothstep(-.02,.04,depth)*opacity);
      `:`
      float y=clamp(-eye.y,0.,1.);
      float along=smoothstep(.02,.46,y);
      float halo=pow(max(0.,dot(-eye,normalize(vec3(-.84,.49,-.51)))),5.);
      vec3 color=mix(vec3(.003346,.095307,.165132),vec3(.035,.67,.67),along*(.25+.84*ridge));
      color+=vec3(.33,.56,.52)*along*halo*(.15+.56*ridge+.67*white);
      color+=vec3(.9,.89,.54)*pow(halo,6.)*smoothstep(.45,.67,ripple)*along;
      color+=vec3(.19,.28,.21)*white*along;
      gl_FragColor=vec4(color,1.);
      `}
      #include <colorspace_fragment>
    }`
 });
 const geo=new T.PlaneGeometry(beach?54:310,beach?24:310,low?48:138,low?36:106);
 geo.rotateX(-Math.PI/2);
 if(beach){
   geo.translate(0,0,9);
   const v=geo.getAttribute('position');
   for(let i=0;i<v.count;i++)v.setY(i,groundHeight(v.getX(i),v.getZ(i),2));
 }
 const mesh=new T.Mesh(geo,mat);
 mesh.frustumCulled=false;
 mesh.renderOrder=beach?1:0;
 return mesh;
}


function buffer(width:number,height:number) {
  const image=new T.FramebufferTexture(width,height);
  image.minFilter=image.magFilter=T.LinearFilter;
  image.generateMipmaps=false;
  return image;
}

/** Compose two real views in display space. Keep the final frame of the
 * previous view on the GPU, including while rebuilding the destination.
 * Only needed for the short overlap, never in the normal game loop. */
export class PassageBlend {
  private scene=new T.Scene();
  private camera=new T.OrthographicCamera(-1,1,1,-1,.1,10);
  private size=new T.Vector2();
  private before:T.FramebufferTexture;
  private after:T.FramebufferTexture;
  private quad:T.Mesh<T.PlaneGeometry,T.ShaderMaterial>;

  constructor(private renderer:T.WebGLRenderer){
    const {x,y}=renderer.getDrawingBufferSize(this.size);
    this.before=buffer(x,y);
    this.after=buffer(x,y);
    this.camera.position.z=1;
    const material=new T.ShaderMaterial({
      uniforms:{
        clock:{value:0}, incoming:{value:this.after}, leaving:{value:this.before},
        change:{value:0}, dissolve:{value:0}, aspect:{value:x/y}
      },
   vertexShader:`
    varying vec2 uv0;
    void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
    varying vec2 uv0;
    uniform sampler2D incoming;
    uniform sampler2D leaving;
    uniform float change;
    uniform float aspect;
    uniform float dissolve;
    uniform float clock;
    ${noise}
    vec2 rotate(vec2 p,float a){return mat2(cos(a),-sin(a),sin(a),cos(a))*p;}
    float mist(vec2 uv, float k) {
      vec2 q=uv*vec2(23.,10.)+vec2(.45*k,1.67*k);
      float n=noise(q)*.56+.31*noise(q*2.7)+.13*noise(q*11.);
      return n;
    }
    void main(){
      vec2 uv=uv0;
      float t=clock;
      vec2 c=uv-.5;
      vec2 p=c*vec2(aspect,1.);
      float r=length(p);
      float fade=dissolve;
      vec3 tint=vec3(0.);
      float haze=0.;
      float glow=0.;
      if(change>2.5){
        // A bank of sunlit cloud moves down across the accelerating ship.
        // The haze rolls away entirely before normal flight is handed back.
        float u=t*t;
        vec2 drift=vec2(.34*u,2.4*u);
        float mass=ridges(p*2.35+drift,u*.7);
        float vapor=ridges(p*4.3+drift*2.+.47*mass,t);
        float edge=c.y+u*2.5-.62+mass*.49;
        float cloud=smoothstep(.03,.46,t)*(1.-smoothstep(.59,.98,t));
        fade=mix(smoothstep(-.4,.48,edge-.09)*smoothstep(0.,.32,t),1.,smoothstep(.76,.98,t));
        haze=cloud*(.5+.49*smoothstep(.2,.7,mass));
        tint=mix(vec3(.38,.64,.78),vec3(.99,.97,.86),smoothstep(.19,.8,.69*mass+.46*vapor));
        glow=cloud*.081*smoothstep(.5,.8,vapor);
      }else if(change>.5&&change<1.5){
        float u=t/.88;
        float f=1.-smoothstep(.0,.95,abs(u));
        float distance=r+.036*sin(5.*atan(p.y,p.x)-5.*t+11.*r);
        float mask=.39+1.6*u-distance/max(1.,aspect/1.82);
        vec2 water=rotate(p,u+2.*r);
        float f0=ridges(water*7.,t*2.);
        fade=smoothstep(-.44,.32,mask+.45*(f0-.5));
        float wave=1.-smoothstep(0.,.85,abs(mask));
        vec2 d=rotate(p,-.51*f*pow(r,1.51))*(1.-.094*f+.025*sin(mask*22.)*wave);
        uv=.5+d/vec2(aspect,1.);
        uv+=wave*(.0028+.009*smoothstep(.22,.56,r))*vec2(sin(f0*18.+.4),cos(f0*25.-.1));
        float thin=pow(max(0.,1.-abs(mask)*6.),3.);
        haze=(.19+.26*smoothstep(.13,.41,r))*wave*(.31+f0);
        glow=thin*.082+wave*.15*smoothstep(.57,.72,f0);
        tint=mix(vec3(.09,.85,.85),vec3(.76,.97,.94),f0);
      }else if(change>1.5){
        float u=t;
        float phase=1.72*u+.06*sin(uv.x*10.+2.*u)+.031*sin(uv.x*22.+8.*u)+.02*sin(uv.x*36.+6.*u);
        float f0=mist(uv,2.*u);
        float dist=c.y+phase+.092*(f0-.5);
        float wave=1.-smoothstep(.0,.278,abs(dist));
        float peak=1.-smoothstep(.0,.046,abs(dist));
        float edge=1.-smoothstep(.0,.009,abs(dist));
        uv.y+=wave*.019*sin(f0*6.+1.9)+.024*wave*wave*sin(dist*39.);
        uv.x+=wave*.015*cos(f0*9.);
        fade=smoothstep(-.06,.08,dist);
        glow=.086*wave+.105*peak+.128*edge+.069*wave*smoothstep(.46,.65,f0);
        tint=mix(vec3(.08,.75,.83),vec3(1.,.96,.79),smoothstep(-.22,.08,dist));
        haze=wave*(.27+.43*peak+.18*f0);
      }
      vec3 col=texture2D(leaving,uv).rgb;
      col=mix(col,texture2D(incoming,uv).rgb,fade);
      col=mix(col,tint,haze)+glow*vec3(.78,.97,1.);
      float dawn=change>1.5&&change<2.5 ? 1.-smoothstep(.0,.56,abs(t)) : 0.;
      vec2 sun=uv0-vec2(.65,.97);
      col+=vec3(.97,.82,.59)*dawn*.136*exp(-dot(sun,sun)*3.1);
      col+=vec3(.045,.037,.018)*dawn*(1.-smoothstep(.0,.21,abs(uv0.y-.69)));
      gl_FragColor=vec4(col,1.);
    }`,
    depthWrite:false,depthTest:false
    });
    this.quad=new T.Mesh(new T.PlaneGeometry(2,2),material);
    this.scene.add(this.quad);
    this.capture();
  }

  private copy(image:T.FramebufferTexture) {
    const {x,y}=this.renderer.getDrawingBufferSize(this.size);
    if(image.image.width!==x||image.image.height!==y){
      image.dispose();
      image=buffer(x,y);
    }
    // Three copies into texture unit zero. If the same image is still bound
    // there, its binding cache can leave the other sampler active. Always
    // select the destination explicitly before the copy, even on a cache hit.
    this.renderer.state.activeTexture(this.renderer.getContext().TEXTURE0);
    this.renderer.copyFramebufferToTexture(image);
    return image;
  }

  capture(){this.before=this.copy(this.before);}

  composite(effect:'dissolve'|'current'|'surf'|'cloud', phase:number){
    this.after=this.copy(this.after);
    const u=this.quad.material.uniforms;
    u.incoming.value=this.after;
    u.leaving.value=this.before;
    u.aspect.value=this.size.x/this.size.y;
    u.clock.value=phase;
    u.change.value=effect==='cloud'?3:effect==='current'?1:effect==='surf'?2:0;
    u.dissolve.value=phase;
    this.renderer.render(this.scene,this.camera);
  }

  dispose(){
    this.before.dispose();
    this.after.dispose();
    this.quad.material.dispose();
    this.quad.geometry.dispose();
    this.scene.clear();
  }
}

/** One draw for the vortex, rising bubbles, or a ballistic spray of droplets.
 * Instance seeds are deterministic and never consume the world's RNG. */
export function spray(kind:'current'|'surf'|'beach',low:boolean){
  const count=low?110:420;
  const geo=new T.BufferGeometry();
  const seed=new T.BufferAttribute(new Float32Array(count*3),3);
  const hash=(i:number)=>{const a=Math.sin(i*123.451+2)*1543.9123;return a-Math.floor(a);};
  for(let i=0;i<count;i++)seed.setXYZ(i,hash(i+673),hash(i+253),hash(i+2314));
  geo.setAttribute('position',seed);
  const material=new T.ShaderMaterial({
    uniforms:{width:{value:1},phase:{value:0},gain:{value:1}},
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      uniform float width,phase,gain;
      varying float alpha;
      void main(){
        float u=position.x, w=position.y, q=position.z;
        float angle=w*6.2831853;
        float size;
        vec3 p;
        ${kind==='beach'?`
          float t=phase+.27-u*.81;
          float r=.49+1.23*q;
          p=vec3(sin(angle)*(r+t*2.6),(1.-u)*.74+.66+t*(1.9+5.23*pow(q,1.91))-t*t*6.9,
                 4.83-u*2.05+cos(angle)*(r+t*2.96)-t*1.3);
          size=.02+.077*pow(q,6.);
          alpha=1.07*smoothstep(0.,.084,t)*smoothstep(.28,.65,p.y);
        `:kind==='current'?`
          float t=fract(u+phase*1.18);
          angle+=2.67*phase+1.83*u;
          float r=(1.35+q*7.9)*(.54+.88*t);
          p=vec3(cos(angle)*r,t*7.-1.,sin(angle)*r);
          size=(.043+pow(u,4.)*.36)*(.65+.54*t);
          alpha=sin(3.14159*t)*1.12;
        `:`
          float t=fract(u+phase*.78);
          p=vec3((q-.5)*12.+.22*sin(phase*4.+angle),t*11.-6.,(w-.5)*13.);
          size=.045+pow(u,4.)*.33;
          alpha=sin(3.14159*t)*smoothstep(.0,1.6,length(p.xz));
        `}
        vec4 eye=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*eye;
        float dist=projectionMatrix[3][3]>0. ? 2./projectionMatrix[1][1] : max(-eye.z,.5);
        gl_PointSize=clamp(width*size/dist,1.,width*.22);
        alpha*=gain*smoothstep(.4,2.,-eye.z)*(1.-smoothstep(18.,38.,-eye.z));
      }`,
   fragmentShader:`
    varying float alpha;
    void main(){
      vec2 uv=gl_PointCoord*2.-1.;
      float r=length(uv);
      float light=1.-smoothstep(.0,.21,length(uv+vec2(.36,.52)));
      float gleam=1.-smoothstep(.0,.39,length(uv-vec2(.27,.58)));
      float outer=smoothstep(.45,.88,r)*(1.-smoothstep(.83,1.,r));
      float rim=.33+.24*sin(atan(uv.x,uv.y)*2.+.17);
      float a=light*.94+gleam*.38+rim*outer+.044*(1.-smoothstep(.3,1.,r));
      gl_FragColor=vec4(.64+.36*light,.91,1.,alpha*a);
    }`
 });

  const points=new T.Points(geo,material);
  points.frustumCulled=false;
  points.renderOrder=5;
  return points;
}
