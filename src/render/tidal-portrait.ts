import * as THREE from 'three';
import type { Settings } from '../game/types';

/** Title diorama: an adult pelagic form, not the body used for game collision.
 * Batches are shared by all three depths. Motion lives entirely on the GPU. */
const sea = /* glsl */ `
  varying vec2 uv0;
  uniform float t, aspect, detail;
  vec2 hash(vec2 p) {
    vec3 n=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
    n+=dot(n,n.yzx+33.33);
    return fract((n.xx+n.yz)*n.zy);
  }
  float grain(vec2 p) {
    vec2 i=floor(p), f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i).x,hash(i+vec2(1.,0.)).x,f.x),
      mix(hash(i+vec2(0.,1.)).x,hash(i+vec2(1.)).x,f.x),f.y);
  }
  vec3 motes(vec2 p,float scale,float lift,float r) {
    vec2 g=p*scale+vec2(.01,-.02)*lift*t;
    vec2 j=hash(floor(g));
    vec2 xy=fract(g)-.35-.3*j;
    float d=dot(xy,xy)*r;
    // Keep the bokeh kernel inside its own lattice cell. The derivative
    // also vanishes at cell boundaries while motes drift across the view.
    float fade=1.-smoothstep(.19,.345,length(xy));
    return mix(vec3(.12,.81,.94),vec3(1.,.51,.18),step(.74,j.x))*
      (exp(-d*95.)*.17+exp(-d*1500.)*.83)*smoothstep(.42,.95,j.y)*fade;
  }
  void main() {
    vec2 p=(uv0-vec2(.70,.56))*vec2(aspect,1.);
    float y=uv0.y;
    vec3 c=mix(vec3(.002,.003,.014),vec3(.007,.068,.123),y*y);
    float beams=p.x-.57*p.y;
    vec2 sun=p-vec2(.24,.57);
    float light=exp(-dot(sun,sun)*5.);
    c+=vec3(.12,.43,.45)*light;
    c+=vec3(.068,.006,.08)*exp(-9.*dot(p+vec2(.08,.2),p+vec2(.08,.2)));
    if (detail>.5) {
      float lane=beams/(1.3-y*.8)+.017*sin(6.*p.y+t*.17);
      float shafts=grain(vec2(lane*13.+t*.08,t*.036));
      float ripples=grain(vec2(lane*57.-t*.15,t*.057));
      c*=.64+.96*shafts;
      c+=vec3(.022,.11,.13)*pow(shafts+.32*ripples,3.)*y*y;
      // Sand and shallow ripples fade into a distant bank.
      float bank=.23+.09*sin(p.x*7.)+.08*grain(vec2(p.x*16.,.2));
      c*=.43+.57*smoothstep(bank-.14,bank+.03,y);
      c+=motes(p,23.,5.,1.4)+motes(p+.17,10.,2.,.02)*.09;
      if(detail>1.5)c+=motes(p+.32,34.,7.,1.5);
    }
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
  }`;

const canopyVertex = /* glsl */ `
  varying vec2 st;
  varying vec3 eye;
  uniform float t;
  void main(){
    float u=uv.x*6.2831853, v=uv.y; st=uv;
    float b=sin(1.7*t);
    float a=v*1.83;
    float folds=cos(u*14.+sin(a*4.)*.43);
    float lobe=cos(7.*u+v*.74);
    float r=sin(a)*(1.+.037*folds*v*v+.027*lobe)*1.44;
    r*=1.+.052*b*v;
    float h=(cos(a)+.21)*1.29 + v*v*v*(folds*.057+lobe*.11+.042*sin(u*28.+t))-.16*b*v*v;
    vec3 p=vec3(cos(u)*r,h,sin(u)*r*.9);
    vec4 view=modelViewMatrix*vec4(p,1.);
    eye=-view.xyz;gl_Position=projectionMatrix*view;
  }`;

const canopy = /* glsl */ `
  varying vec2 st;
  varying vec3 eye;
  uniform float t;
  uniform float intensity;
  void main(){
    float v=st.y;
    vec3 n=normalize(cross(dFdx(eye),dFdy(eye)));
    float rim=1.-abs(dot(normalize(eye),n));
    float a=st.x*6.2831853+sin(v*4.)*.03;
    float u=a*7.;
    float rib=abs(sin(u));
    float flutter=sin(a*21.+5.*v+t*.1);
    float fine=abs(sin(u*4.+.72*sin(v*15.+u)+.15*flutter));
    float grain=sin(a*91.+flutter)*sin(v*132.+u*2.);
    float filament=exp(-rib*12.)+.29*exp(-fine*14.)+.17*exp(-abs(sin(u*2.+v))*13.);
    float fringe=smoothstep(.71,.99,v);
    float end=1.-v;
    float rimLight=pow(rim,2.1);
    float fire=exp(-abs(sin(u*.5-.8))*5.-abs(v-.59)*6.);
    float edge=exp(-end*62.)+.28*exp(-abs(end-.04)*142.);
    float pearl=exp(-abs(end-.016)*108.)*pow(.5+.5*cos(u*12.),3.);
    vec3 indigo=vec3(.018,.012,.14);
    vec3 marine=mix(vec3(.014,.11,.29),vec3(.006,.4,.5),.5+.5*flutter);
    vec3 skin=mix(marine,indigo,smoothstep(.28,.92,v)*(.54+.36*sin(u*2.)));
    vec3 cold=vec3(.16,.88,1.);
    vec3 gold=vec3(1.,.34,.12);
    skin*=.6+.47*max(0.,dot(n,normalize(vec3(.6,.8,.42))))+.055*grain;
    skin+=cold*(.31+sin(11.*v-1.6*t)*.09)*filament+gold*fire*.89;
    skin+=mix(cold,vec3(.9,.86,1.),rimLight)*rimLight*1.45;
    skin+=mix(vec3(.30,.8,1.),gold,.5+.5*flutter)*(.25*fringe+1.6*edge);
    skin+=vec3(1.,.7,.3)*(pearl+fringe*filament*.66);
    // Warm radial canals show through the clear rim of the bell.
    skin+=gold*pow(.5+.5*cos(2.*u+.44*sin(17.*v)),6.)*smoothstep(.13,.74,v)*.41;
    gl_FragColor=vec4(skin,(.55+.33*rim+.27*edge-.24*fringe)*intensity);
    #include <colorspace_fragment>
  }`;

const strandVertex = /* glsl */ `
  attribute vec4 strand;
  varying vec3 sheen;
  varying vec2 st;
  uniform float t;
  void main(){
    float a=strand.x, style=strand.y, len=strand.z, width=strand.w;
    float v=uv.y, side=uv.x*2.-1.; st=uv;
    float drift=t*.77;
    float wave=sin(v*13.+a*1.5-drift);
    float curl=sin(v*35.-drift*2.+a*5.);
    float theta=a+style*v*1.73+.18*wave;
    float radius=mix(1.32,.44,style)*(1.-v*.62+.10*wave+.045*sin(t*1.7));
    float ruffle=1.+style*(.41*curl+.24*sin(v*68.+a*2.-drift));
    float w=width*ruffle*(1.-v*.93);
    float anchor=mix(.05*cos(14.*a)+.1*cos(7.*a+.74)-.14*sin(t*1.7),.89,style);
    vec3 p=vec3(cos(theta)*radius,anchor-v*len,sin(theta)*radius*.9);
    p.x+=v*(.44*wave-.62)+v*v*.46*cos(drift+6.*v);
    p.x+=side*w;
    p.z+=v*.28*curl+side*w*sin(v*41.+a)*.74;
    p.y+=style*side*w*curl+v*wave*.086;
    sheen=vec3(style,.5+.5*sin(a*12.),curl);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }`;
const strandColor = /* glsl */ `
  varying vec2 st;
  varying vec3 sheen;
  uniform float t, intensity;
  void main(){
    float edge=abs(st.x*2.-1.);
    float lace=pow(edge,4.)+pow(1.-edge,4.)*.61;
    float dash=pow(.5+.5*cos(95.*st.y+sheen.z-t*1.4),7.);
    vec3 cool=vec3(.05,.69,.97);
    vec3 amber=vec3(1.,.38,.096);
    vec3 tint=mix(cool,amber,smoothstep(.44,.82,sheen.y));
    vec3 body=mix(tint,vec3(.26,.073,.40),sheen.x*.61);
    body*=.56+.38*sheen.z+.46*dash;
    body+=tint*(lace+.4*dash)+vec3(.34,.85,1.)*dash*lace;
    gl_FragColor=vec4(body,intensity*(1.-st.y*st.y)*(.63-.19*sheen.x+.16*lace));
    #include <colorspace_fragment>
  }`;

function strands() {
  const pos:number[]=[], uv:number[]=[], data:number[]=[], indices:number[]=[];
  for(let i=0;i<42;i++){
    const style=i<9?1:0, steps=style?96:62;
    const a=6.2831853*(style?i/9:(i-9)/33);
    const length=style?2.45+.53*Math.cos(i*3.8):2.75+1.37*Math.sin(9.14*i);
    const width=style?.192:.014+.006*Math.sin(i*7.31);
    for(let j=0;j<=steps;j++){
      const n=pos.length/3;
      for(const side of [0,1]) {
        pos.push(0,0,0); uv.push(side,j/steps); data.push(a,style,length,width);
      }
      if(j!==steps) indices.push(n,n+2,n+1,n+1,n+2,n+3);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setAttribute('strand',new THREE.Float32BufferAttribute(data,4));
  geo.setIndex(indices);return geo;
}

/** One full screen layer, one translucent canopy and one frill batch. */
export class TidalPortrait {
  readonly scene=new THREE.Scene();
  readonly camera=new THREE.PerspectiveCamera(36,1,.1,80);
  private time={value:0};private detail={value:1};private aspect={value:1};
  private drifters:THREE.Group[]=[];
  private pointer=new THREE.Vector2();
  private offset=new THREE.Vector2();

  constructor() {
    this.camera.position.z=10.4;
    const background=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
      uniforms:{t:this.time,aspect:this.aspect,detail:this.detail},depthWrite:false,depthTest:false,
      vertexShader:'varying vec2 uv0; void main(){uv0=uv;gl_Position=vec4(position.xy,1.0,1.0);}',
      fragmentShader:sea,
    }));
    background.frustumCulled=false;background.renderOrder=-1000;this.scene.add(background);
    const bell=new THREE.PlaneGeometry(1,1,132,44), fibres=strands();
    for(const [index,intensity] of [.18,.29,1].entries()){
      const group=new THREE.Group();
      group.name=index===2?'tidal-hero':'tidal-drifter';
      for(const [j, geometry] of [fibres,bell].entries()){
        const piece=new THREE.Mesh(geometry,new THREE.ShaderMaterial({
          uniforms:{t:this.time,intensity:{value:intensity}},transparent:true,side:THREE.DoubleSide,
          forceSinglePass:true,depthWrite:false,
          vertexShader:j?canopyVertex:strandVertex,fragmentShader:j?canopy:strandColor,
          blending:j?THREE.NormalBlending:THREE.AdditiveBlending,
        }));
        piece.frustumCulled=false;piece.renderOrder=10*index+j;
        group.add(piece);
      }
      this.scene.add(group);this.drifters.push(group);
    }
  }

  resize(aspect:number) {
    this.aspect.value=this.camera.aspect=aspect;
    this.camera.updateProjectionMatrix();
  }

  aim(x:number,y:number) {this.pointer.set(x,y);}

  update(time:number,settings:Settings) {
    const t=settings.reducedMotion?0:time, a=this.aspect.value;
    this.time.value=t;
    this.detail.value=settings.quality==='low'?0:settings.quality==='medium'?1:2;
    if(settings.reducedMotion)this.offset.set(0,0);
    else this.offset.lerp(this.pointer,.055);
    const x=this.offset.x, y=this.offset.y;
    for(let i=0;i<this.drifters.length;i++){
      const obj=this.drifters[i], hero=i===2;
      obj.visible=hero||settings.quality!=='low';
      const scale=hero?Math.min(1.1,a*.64):i?.34:.22;
      obj.scale.setScalar(scale);
      obj.position.set((hero?1.39:i?.17:3.18)*a+.075*Math.sin(.28*t+i)+x*.19,
        (hero?.89:i?-.21:1.32)+.12*Math.sin(.7*t+i)+y*.12,hero?0:-1.7);
      obj.rotation.set(-.19+.085*Math.sin(t*.23),t*.065+i+x*.17,
        (hero?-.34:i?.26:-.63)+.079*Math.sin(.39*t+i));
    }
  }
}
