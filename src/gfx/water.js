// Agua: reflejo plano (cámara espejada), ondas, Fresnel, cáusticas en el fondo.
import * as THREE from '../../vendor/three.module.js';
const vert=`
attribute float aDepth; varying float vDepth; varying vec3 vW; varying vec4 vRef; uniform mat4 uTex;
#include <fog_pars_vertex>
void main(){ vDepth=aDepth; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vRef=uTex*w;
  vec4 mvPosition=viewMatrix*w; gl_Position=projectionMatrix*mvPosition;
  #include <fog_vertex>
}`;
const frag=`
uniform sampler2D tRef; uniform float uTime,uRef; uniform vec3 uDeep,uBed,uSky,uHor,uSun,uSunDir; uniform float uRain;
varying float vDepth; varying vec3 vW; varying vec4 vRef;
#include <common>
#include <fog_pars_fragment>
vec2 h2(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}
// anillos de gotas de lluvia: una por celda, nacen, se expanden y se apagan
vec2 rings(vec2 p,float t){vec2 g=floor(p*1.6),f=fract(p*1.6)-.5,acc=vec2(0.);
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 c=g+vec2(x,y),h=h2(c),o=h-.5+vec2(x,y),d=f-o*.8; float ph=fract(t*.55+h.x*7.);
    float r=length(d),ring=sin((r-ph*.5)*55.)*smoothstep(.5,0.,ph*1.0)*smoothstep(.06,0.,abs(r-ph*.5)); acc+=normalize(d+1e-4)*ring*.5;}
  return acc;}
float worley(vec2 p,float t){vec2 i=floor(p),f=fract(p);float a=8.,b=8.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),o=.5+.42*sin(t+6.2831*h2(i+g));float d=length(g+o-f);
    if(d<a){b=a;a=d;}else if(d<b)b=d;} return b-a;}
void main(){
  vec2 p=vW.xz; float t=uTime;
  vec2 n2=vec2(cos(p.x*1.3+t*1.7)+cos((p.x+p.y)*.7-t*1.1)+.5*cos(p.x*3.1-p.y*2.3+t*2.6),
               cos(p.y*1.1-t*1.4)+cos((p.x-p.y)*.9+t*1.3)+.5*cos(p.y*3.4+p.x*1.9-t*2.2));
  vec2 n3=vec2(cos(p.x*7.3+t*3.1)+cos((p.x-p.y)*5.7-t*2.4),cos(p.y*6.9-t*2.8)+cos((p.x+p.y)*6.1+t*2.2));
  vec2 rr=uRain>0.?rings(p,t)*uRain:vec2(0.);
  vec3 n=normalize(vec3(n2.x*.035+n3.x*.008+rr.x*.12,1.,n2.y*.035+n3.y*.008+rr.y*.12)); vec3 v=normalize(cameraPosition-vW);
  float fres=.06+.94*pow(1.-clamp(dot(n,v),0.,1.),3.);
  vec3 r=reflect(-v,n); vec3 sky=mix(uHor,uSky,clamp(r.y*2.2,0.,1.));
  vec3 refl=sky;
  if(uRef>.5){vec2 uv=vRef.xy/vRef.w+n.xz*.6/(1.+vRef.w*.05); refl=texture2D(tRef,uv).rgb;}
  // fondo visible en la orilla, con cáusticas
  float shallow=1.-clamp(vDepth,0.,1.);
  vec2 q=p*.75+n.xz*3.;
  float c=pow(1.-clamp(worley(q,t*1.3),0.,1.),7.)+pow(1.-clamp(worley(q*1.7+3.1,t*1.7),0.,1.),9.)*.6;
  vec3 bed=mix(uDeep,uBed,shallow*shallow)+uSun*c*(.03+shallow*shallow*.2);
  float foam=smoothstep(.86,.97,shallow)*(.55+.45*worley(p*2.2+t*.1,t*.5))*(.5+.5*sin(t*1.2+p.x*.3));
  bed=mix(bed,vec3(.9,.92,.95),foam*.35);
  bed=mix(bed,uDeep*1.6,.35*shallow+.25);
  vec3 col=mix(bed,refl,clamp(fres+.2,0.,.85));
  col+=uSun*(pow(max(dot(r,uSunDir),0.),140.)*1.6+pow(max(dot(r,uSunDir),0.),14.)*.22);
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;
export function makeWater(renderer){
  const uniforms={...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),tRef:{value:null},uTex:{value:new THREE.Matrix4()},uTime:{value:0},uRain:{value:0},uRef:{value:0},
    uDeep:{value:new THREE.Color()},uBed:{value:new THREE.Color()},uSky:{value:new THREE.Color()},uHor:{value:new THREE.Color()},uSun:{value:new THREE.Color()},uSunDir:{value:new THREE.Vector3(0,1,0)}};
  const material=new THREE.ShaderMaterial({uniforms,vertexShader:vert,fragmentShader:frag,fog:true});
  const cam=new THREE.PerspectiveCamera(),look=new THREE.Vector3(),size=new THREE.Vector2();
  let target=null,scale=0;
  return {
    material,
    setTheme(th,sunDir){uniforms.uRain.value=th.rain?1:0;uniforms.uDeep.value.set(th.water).multiplyScalar(.35);uniforms.uBed.value.set(th.bed);uniforms.uSky.value.set(th.top);uniforms.uHor.value.set(th.hor);uniforms.uSun.value.set(th.sun);uniforms.uSunDir.value.copy(sunDir);},
    setQuality(s){scale=s;target?.dispose();target=null;uniforms.uRef.value=s>0?1:0;uniforms.tRef.value=null;},
    // dibuja la escena vista desde debajo del agua; "ocultar" = todo lo que está a ras de suelo
    reflect(scene,camera,ocultar){
      if(!scale)return;
      renderer.getDrawingBufferSize(size);const w=Math.max(64,Math.round(size.x*scale)),h=Math.max(64,Math.round(size.y*scale));
      if(!target)target=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType});else if(target.width!==w||target.height!==h)target.setSize(w,h);
      camera.updateMatrixWorld();camera.getWorldDirection(look).multiplyScalar(20).add(camera.position);
      cam.position.set(camera.position.x,-camera.position.y,camera.position.z);cam.up.set(0,-1,0);look.y=-look.y;cam.lookAt(look);
      cam.projectionMatrix.copy(camera.projectionMatrix);cam.projectionMatrixInverse.copy(camera.projectionMatrixInverse);cam.updateMatrixWorld();
      uniforms.uTex.value.set(.5,0,0,.5, 0,.5,0,.5, 0,0,.5,.5, 0,0,0,1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
      uniforms.tRef.value=null;
      const vis=ocultar.map(o=>o.visible);ocultar.forEach(o=>o.visible=false);
      const auto=renderer.shadowMap.autoUpdate;renderer.shadowMap.autoUpdate=false;
      renderer.setRenderTarget(target);renderer.render(scene,cam);renderer.setRenderTarget(null);
      renderer.shadowMap.autoUpdate=auto;ocultar.forEach((o,i)=>o.visible=vis[i]);
      uniforms.tRef.value=target.texture;
    }
  };
}
