/** Menu only: the microscope and the orbital view share the same light language.
 * Drawn inside the original backdrop pass. No random stream, textures or render targets.
 * The caller supplies the presentation clock (zero under reduced motion). */
export const tidalPortraitFragment = /* glsl */ `
  varying vec2 backdropUV;
  uniform float portraitTime;
  uniform float aspect;
  uniform float detail;

  vec2 seed(vec2 id) {
    vec3 n = fract(id.xyx * vec3(.1031, .1030, .0973));
    n += dot(n, n.yzx + 33.33);
    return fract((n.xx + n.yz) * n.zy);
  }

  // Depth from two sparse fields of suspended plankton, not scene particles.
  vec3 spores(vec2 uv, float size, float time) {
    vec2 grid = uv * size + vec2(.17, -.21) * time;
    vec2 r = seed(floor(grid));
    vec2 p = fract(grid) - (.18 + .64 * r);
    float d = dot(p,p);
    float falloff = exp(-d * 125.) * .045 + exp(-d * 1800.) * .75;
    return mix(vec3(.23,.85,1.),vec3(1.,.53,.17),step(.74,r.x)) * falloff
      * smoothstep(.5,.91,r.y);
  }

  void main() {
    vec2 p = (backdropUV - vec2(.705,.515)) * vec2(aspect,1.);
    float d = length(p);
    vec3 ink = vec3(.002,.006,.022);
    ink += exp(-d*d*6.8) * vec3(.009,.10,.125);
    ink += vec3(.069,.031,.023) * exp(-12.*dot(p-vec2(.23,.28),p-vec2(.23,.28)));
    if (detail > .5) {
      float t = portraitTime * .15;
      float flow = p.x + p.y*.53 + .034*sin(18.*p.y+t) + .022*sin(26.*p.x-t);
      float shafts = pow(.5+.5*cos(flow*23.+t),3.);
      ink += vec3(.012,.067,.077) * shafts * smoothstep(.0,.53,p.y) * exp(-3.*abs(p.x));
      // A subtle, refracted meniscus; broken rings suggest a real drop, not a HUD target.
      float radius = d + .008*sin(p.x*19.+t) + .006*cos(p.y*10.-t);
      float arc = exp(-abs(radius-.362)*245.) + .42*exp(-abs(radius-.383)*380.);
      float lobe = smoothstep(.03,.34,abs(dot(p,vec2(.52,.85))));
      ink += arc * lobe * mix(vec3(.027,.25,.3),vec3(.39,.20,.075),smoothstep(.15,.38,p.y));
      ink += spores(p, 14., t);
      if (detail > 1.5) ink += .5 * spores(p + .13, 30., t * .6);
    }
    gl_FragColor = vec4(ink, 1.);
    #include <colorspace_fragment>
  }
`;
