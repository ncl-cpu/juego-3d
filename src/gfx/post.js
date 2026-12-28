// Postproceso propio: oclusión ambiental, niebla volumétrica, brillo (bloom) y mapeo de tonos ACES.
import * as THREE from '../../vendor/three.module.js';
const vs=`varying vec2 vUv; void main(){vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.);}`;
const DOWN=`uniform sampler2D tSrc; uniform vec2 uPx; uniform float uThr; varying vec2 vUv;
  vec3 s(vec2 o){return texture2D(tSrc,vUv+o*uPx).rgb;}
  void main(){vec3 c=(s(vec2(0))*4.+s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1)))/8.;
    if(uThr>0.){float l=max(c.r,max(c.g,c.b));c*=max(l-uThr,0.)/max(l,.001);c=min(c,vec3(6.));}
    gl_FragColor=vec4(c,1.);}`;
const UP=`uniform sampler2D tSrc; uniform vec2 uPx; varying vec2 vUv;
  vec3 s(vec2 o){return texture2D(tSrc,vUv+o*uPx).rgb;}
  void main(){vec3 c=s(vec2(-1,0))+s(vec2(1,0))+s(vec2(0,-1))+s(vec2(0,1))+(s(vec2(-.5,-.5))+s(vec2(.5,-.5))+s(vec2(-.5,.5))+s(vec2(.5,.5)))*2.;
    gl_FragColor=vec4(c/12.,1.);}`;
const FINAL=`
uniform sampler2D tColor,tDepth,tBloom; uniform mat4 uProj,uProjInv,uCamWorld; uniform vec3 uCam,uFog,uSun,uSunDir,uTint; uniform float uTime,uDensity,uExposure,uBloom,uSat;
varying vec2 vUv;
vec3 viewPos(vec2 uv){float d=texture2D(tDepth,uv).x; vec4 p=uProjInv*vec4(uv*2.-1.,d*2.-1.,1.); return p.xyz/p.w;}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){
  vec3 col=texture2D(tColor,vUv).rgb;
  float d=texture2D(tDepth,vUv).x; vec3 p=viewPos(vUv); float dist=length(p); float jit=ign(gl_FragCoord.xy);
  #if AO>0
  if(d<.99999&&-p.z<70.){
    vec3 n=normalize(cross(dFdx(p),dFdy(p)));
    float rad=.9, rs=rad*uProj[1][1]*.5/-p.z, occ=0.; rs=min(rs,.09);
    for(int i=0;i<AO;i++){float fi=(float(i)+.5)/float(AO), a=float(i)*2.39996+jit*6.2831;
      vec2 o=vec2(cos(a)*uProj[0][0]/uProj[1][1],sin(a))*rs*sqrt(fi);
      vec3 v=viewPos(vUv+o)-p; float l=length(v);
      occ+=max(dot(n,v/max(l,.001))-.12,0.)*(1.-smoothstep(rad*.6,rad*1.8,l));}
    float ao=clamp(1.-occ/float(AO)*1.9,0.25,1.);
    col*=mix(ao,1.,smoothstep(35.,70.,-p.z));
  }
  #endif
  // polvo en el aire: se recorre el rayo y cada tramo recoge luz del sol
  vec3 w=(uCamWorld*vec4(p,1.)).xyz, dir=normalize(w-uCam);
  float len=d<.99999?min(dist,90.):90., tramo=len/float(STEPS), T=1.; vec3 acc=vec3(0.);
  float g=.6, mu=dot(dir,uSunDir), phase=(1.-g*g)/pow(1.+g*g-2.*g*mu,1.5);
  vec3 wind=vec3(uTime*.35,0.,uTime*.18);
  for(int i=0;i<STEPS;i++){
    vec3 q=uCam+dir*(float(i)+jit)*tramo;
    float dens=uDensity*exp(-max(q.y,0.)/6.)*(.25+1.9*pow(n3(q*.16+wind),2.));
    float a=1.-exp(-dens*tramo);
    acc+=T*a*(uFog*.8+uSun*phase*.22); T*=1.-a;
  }
  col=col*T+acc;
  #if BLOOM
  col+=texture2D(tBloom,vUv).rgb*uBloom;
  #endif
  // mapeo de tonos ACES y color
  col*=uExposure*uTint;
  col=clamp((col*(2.51*col+.03))/(col*(2.43*col+.59)+.14),0.,1.);
  col=mix(vec3(dot(col,vec3(.2126,.7152,.0722))),col,uSat);
  vec2 c=vUv-.5; col*=1.-dot(c,c)*.45;
  col=mix(col*12.92,1.055*pow(col,vec3(1./2.4))-.055,step(.0031308,col));
  gl_FragColor=vec4(col+(jit-.5)/255.,1.);
}`;
export function makePost(renderer){
  const tri=new THREE.BufferGeometry();tri.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
  const quad=new THREE.Mesh(tri),scene=new THREE.Scene(),cam=new THREE.Camera();quad.frustumCulled=false;scene.add(quad);
  const mk=(fragmentShader,uniforms,extra={})=>new THREE.ShaderMaterial({vertexShader:vs,fragmentShader,uniforms,depthTest:false,depthWrite:false,...extra});
  const down=mk(DOWN,{tSrc:{value:null},uPx:{value:new THREE.Vector2()},uThr:{value:0}});
  const up=mk(UP,{tSrc:{value:null},uPx:{value:new THREE.Vector2()}},{blending:THREE.AdditiveBlending,transparent:true});
  const u={tColor:{value:null},tDepth:{value:null},tBloom:{value:null},uProj:{value:new THREE.Matrix4()},uProjInv:{value:new THREE.Matrix4()},uCamWorld:{value:new THREE.Matrix4()},
    uCam:{value:new THREE.Vector3()},uFog:{value:new THREE.Color()},uSun:{value:new THREE.Color()},uSunDir:{value:new THREE.Vector3(0,1,0)},uTint:{value:new THREE.Color(1,1,1)},
    uTime:{value:0},uDensity:{value:.002},uExposure:{value:1.1},uBloom:{value:.6},uSat:{value:1.1}};
  const final=mk(FINAL,u,{defines:{AO:8,STEPS:6,BLOOM:1}});
  let main=null,chain=[],on=false,lite=false;const size=new THREE.Vector2();
  function free(){main?.depthTexture.dispose();main?.dispose();chain.forEach(t=>t.dispose());main=null;chain=[];}
  function ensure(){
    renderer.getDrawingBufferSize(size);const w=Math.max(8,size.x|0),h=Math.max(8,size.y|0);
    if(main&&main.width===w&&main.height===h)return;
    free();main=new THREE.WebGLRenderTarget(w,h,{type:lite?THREE.UnsignedByteType:THREE.HalfFloatType,samples:lite?2:4,depthTexture:new THREE.DepthTexture(w,h)});
    chain=lite?[]:[1,2,3,4].map(i=>new THREE.WebGLRenderTarget(Math.max(1,w>>i),Math.max(1,h>>i),{type:THREE.HalfFloatType,depthBuffer:false}));
  }
  const pass=(mat,target)=>{quad.material=mat;renderer.setRenderTarget(target);renderer.render(scene,cam);};
  return {
    setQuality(q){free();on=!!q.post;lite=q.post==='lite';if(on){final.defines.AO=q.ao;final.defines.STEPS=q.steps;final.defines.BLOOM=lite?0:1;final.needsUpdate=true;}},
    setTheme(th,sunDir){u.uFog.value.set(th.hor);u.uSun.value.set(th.sun);u.uSunDir.value.copy(sunDir);u.uDensity.value=th.dust3d;u.uExposure.value=th.exposure;u.uTint.value.setRGB(...th.tint);u.uBloom.value=th.bloom;u.uSat.value=th.sat;},
    render(sc,camera,time){
      if(!on){renderer.setRenderTarget(null);renderer.render(sc,camera);return;}
      ensure();renderer.setRenderTarget(main);renderer.render(sc,camera);
      let src=main;
      if(!lite)chain.forEach((t,i)=>{down.uniforms.tSrc.value=src.texture;down.uniforms.uPx.value.set(1/src.width,1/src.height);down.uniforms.uThr.value=i?0:1.05;pass(down,t);src=t;});
      const auto=renderer.autoClear;renderer.autoClear=false;
      if(!lite)for(let i=chain.length-1;i>0;i--){up.uniforms.tSrc.value=chain[i].texture;up.uniforms.uPx.value.set(1/chain[i].width,1/chain[i].height);pass(up,chain[i-1]);}
      renderer.autoClear=auto;
      u.tColor.value=main.texture;u.tDepth.value=main.depthTexture;u.tBloom.value=lite?main.texture:chain[0].texture;u.uTime.value=time;
      u.uProj.value.copy(camera.projectionMatrix);u.uProjInv.value.copy(camera.projectionMatrixInverse);u.uCamWorld.value.copy(camera.matrixWorld);u.uCam.value.copy(camera.position);
      pass(final,null);
    }
  };
}
