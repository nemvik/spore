import * as THREE from 'three';

/** A stationary graduated glass table. Keep the centre colour neutral while
 * checking pigments. No lights or pickable surfaces are added to the model. */
export class SculptureStudio {
  private feet=Array.from({length:12},()=>new THREE.Vector3());
  private footCount={value:0};
  private shadow=new THREE.Vector4();
  private shape=new THREE.Vector2();
  private footPoint=new THREE.Vector3();

  constructor(scene:THREE.Scene,private floor:THREE.Group){
    const backdrop=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
      depthTest:false,depthWrite:false,
      vertexShader:`
        varying vec2 uv0;
        void main(){
          uv0=uv;
          gl_Position=vec4(position.xy,1.,1.);
        }`,
      fragmentShader:`
        varying vec2 uv0;
        void main(){
          vec2 offset=(uv0-vec2(.5,.58))*vec2(1.72,1.);
          float light=exp(-6.*dot(offset,offset));
          float shafts=pow(.5+.5*cos((uv0.x+.31*uv0.y)*25.),6.);
          vec3 sky=mix(vec3(.002,.011,.022),vec3(.039,.126,.159),light);
          sky+=vec3(.012,.024,.022)*shafts*uv0.y*light;
          gl_FragColor=vec4(sky,1.);
          #include <colorspace_fragment>
        }`,
    }));
    backdrop.name='studio-backdrop';backdrop.frustumCulled=false;backdrop.renderOrder=-10;
    backdrop.raycast=()=>{};
    const table=new THREE.Mesh(new THREE.PlaneGeometry(45,45).rotateX(-Math.PI/2),new THREE.ShaderMaterial({
      uniforms:{
        feet:{value:this.feet},footCount:this.footCount,
        shadow:{value:this.shadow},shape:{value:this.shape},
      },
      vertexShader:`
        varying vec2 point;
        void main(){
          point=position.xz;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec2 point;
        uniform vec3 feet[12];
        uniform int footCount;
        uniform vec4 shadow;
        uniform vec2 shape;
        float rule(float x,float width){
          float aa=max(.0001,fwidth(x)*.68);
          return 1.-smoothstep(width-aa,width+aa,abs(x));
        }
        void main(){
          float r=length(point);
          float theta=atan(point.y,point.x+.00001);
          float primary=rule(r-3.18,.013);
          float bevel=rule(r-3.29,.043);
          float rim=rule(r-3.36,.009);
          float etch=rule(r-2.65,.006)+rule(r-4.9,.009)+rule(r-7.5,.008);
          float major=rule(sin(theta*6.),.028)*rule(r-2.93,.19);
          float minor=rule(sin(theta*36.),.079)*rule(r-3.04,.063);
          vec3 colour=mix(vec3(.006,.019,.036),vec3(.043,.106,.133),exp(-.10*r*r));
          colour+=vec3(.028,.052,.059)*(1.-smoothstep(3.21,3.33,r));
          colour+=vec3(.01,.048,.057)*exp(-9.*abs(r-3.36));
          float sheen=.5+.5*cos(3.*theta+1.6);
          colour+=vec3(.065,.35,.33)*(.38*etch+.2*minor+primary+.45*rim+bevel*(.08+.54*sheen));
          colour+=vec3(.55,.36,.15)*major;
          vec2 d=point-shadow.xy;
          d=vec2(d.x*shadow.z-d.y*shadow.w,d.y*shadow.z+d.x*shadow.w)/shape;
          float shade=.68*exp(-dot(d,d)*1.8);
          for(int i=0;i<12;i++){
            if(i>=footCount)break;
            vec2 delta=(point-feet[i].xy)*vec2(3.7,3.25);
            shade=max(shade,feet[i].z*exp(-dot(delta,delta)));
          }
          colour*=1.-shade;
          // Dissolve the distant floor into the studio, even at grazing angles.
          gl_FragColor=vec4(colour,1.-smoothstep(6.,19.,r));
          #include <colorspace_fragment>
        }`,
      transparent:true,
    }));
    table.name='studio-table';table.raycast=()=>{};table.renderOrder=-2;
    this.floor.add(table);
    scene.add(backdrop,this.floor);
  }

  update(model:THREE.Group,width:number,length:number){
    const {x,z}=model.position,yaw=model.rotation.y;
    this.shadow.set(x,z,Math.cos(yaw),Math.sin(yaw));
    this.shape.set(.65+width*.73,.89+length*1.41);
    // The posing system writes the actual end joint positions every frame.
    // Contacts lift with the gait and disappear during jumps.
    let index=0;
    for(const limb of (model.userData.creatureLimbs??[]) as THREE.Group[]){
      const foot=limb.userData.end as THREE.Group;
      if(foot.userData.kind!=='foot')continue;
      foot.getWorldPosition(this.footPoint);
      const p=this.footPoint;
      const weight=1-THREE.MathUtils.smoothstep(p.y-this.floor.position.y,.12,.65);
      this.feet[index++].set(p.x,p.z,.97*weight);
      if(index===this.feet.length)break;
    }
    this.footCount.value=index;
  }
}
