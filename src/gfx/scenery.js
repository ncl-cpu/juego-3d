// Banderas de tela (dejan pasar la luz), barriles oxidados con fuego, postes cromados.
import * as THREE from '../../vendor/three.module.js';
import * as T from '../track.js';
import {rust,cubaFlag} from './textures.js';
const uTime={value:0};
const fogU=()=>THREE.UniformsUtils.clone(THREE.UniformsLib.fog);
const tail=`
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>`;
function flagMaterial(map,th,sunDir){
  const m=new THREE.ShaderMaterial({fog:true,side:THREE.DoubleSide,
    uniforms:{...fogU(),map:{value:null},uTime:{value:0},uSun:{value:new THREE.Color(th.sun)},uAmb:{value:new THREE.Color(th.hemi[0])},uSunDir:{value:sunDir.clone()}},
    vertexShader:`uniform float uTime; varying vec2 vUv; varying vec3 vN; varying vec3 vW;
      #include <fog_pars_vertex>
      void main(){vUv=uv; vec3 p=position; vec4 w0=modelMatrix*vec4(position,1.);
        float ph=uTime*5.-uv.x*7.+w0.x*.3+w0.z*.2, a=uv.x*.28;
        p.z+=sin(ph)*a; p.y+=sin(ph*.7)*a*.35-uv.x*uv.x*.15;
        float dz=cos(ph)*(-7.)*a+sin(ph)*.28;
        vN=normalize(mat3(modelMatrix)*vec3(-dz/2.4,0.,1.));
        vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; vec4 mvPosition=viewMatrix*w; gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:`uniform sampler2D map; uniform vec3 uSun,uAmb,uSunDir; varying vec2 vUv; varying vec3 vN; varying vec3 vW;
      #include <common>
      #include <fog_pars_fragment>
      void main(){vec3 c=texture2D(map,vUv).rgb; vec3 v=normalize(cameraPosition-vW); vec3 n=normalize(vN); if(dot(n,v)<0.)n=-n;
        float front=max(dot(n,uSunDir),0.);
        float back=max(dot(-n,uSunDir),0.);                    // luz que atraviesa la tela
        float scatter=pow(max(dot(-v,uSunDir),0.),4.);
        float weave=.94+.06*sin(vUv.x*420.)*sin(vUv.y*260.);
        vec3 col=c*weave*(uAmb*.55+uSun*(front*.6+back*.75+scatter*1.6));
        gl_FragColor=vec4(col,1.);${tail}
      }`});
  m.uniforms.map.value=map;m.uniforms.uTime=uTime;return m;
}
function fireMaterial(){
  const m=new THREE.ShaderMaterial({fog:false,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uTime:{value:0}},
    vertexShader:`attribute vec3 aPos; attribute float aSeed; varying vec2 vUv; varying float vSeed;
      void main(){vUv=uv; vSeed=aSeed; vec4 mv=viewMatrix*vec4(aPos,1.); mv.xy+=vec2(position.x*1.3,(position.y+.5)*2.1); gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`uniform float uTime; varying vec2 vUv; varying float vSeed;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      void main(){float t=uTime*2.4+vSeed*9.; vec2 u=vUv;
        float k=n(vec2(u.x*4.,u.y*3.-t))*.65+n(vec2(u.x*9.,u.y*7.-t*1.8))*.35;
        u.x+=(k-.5)*.45*u.y;
        float shape=1.-smoothstep(.08,.5,abs(u.x-.5)*(1.+u.y*1.6));
        float a=clamp(shape*(1.15-u.y)+(k-.62)*1.5*shape,0.,1.)*smoothstep(0.,.08,u.y);
        vec3 c=mix(vec3(1.6,.12,0.),vec3(4.5,1.7,.2),smoothstep(.2,.7,a));
        c=mix(c,vec3(6.,4.8,2.2),smoothstep(.75,1.,a));
        gl_FragColor=vec4(c*a,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
  m.uniforms.uTime=uTime;return m;
}
export function makeScenery(add,th,sunDir,env,glowTex,flat){
  const o=new THREE.Object3D();
  const inst=(geo,mat,list,place)=>{const m=add(new THREE.InstancedMesh(geo,mat,list.length));list.forEach((e,i)=>{o.position.set(0,0,0);o.rotation.set(0,0,0);o.scale.set(1,1,1);place(e,i);o.updateMatrix();m.setMatrixAt(i,o.matrix);});m.castShadow=true;return m;};
  const at=(s,off)=>{const p=T.pointAt(s);return {x:p.x+p.nx*off,z:p.z+p.nz*off,a:Math.atan2(p.tx,p.tz)};};
  // banderas a ambos lados
  const fc=document.createElement('canvas');fc.width=256;fc.height=128;cubaFlag(fc.getContext('2d'),0,0,256,128);
  const ft=new THREE.CanvasTexture(fc);ft.colorSpace=THREE.SRGBColorSpace;ft.anisotropy=8;
  const flags=[];for(let s=18,i=0;s<T.LENGTH-20;s+=85,i++)flags.push(at(s,(i%2?-1:1)*(T.WALL-1.2)));
  flags.push(at(6,T.WALL-1.2),at(6,-(T.WALL-1.2)),at(T.LENGTH-6,T.WALL-1.2),at(T.LENGTH-6,-(T.WALL-1.2)));
  const cloth=new THREE.PlaneGeometry(3,1.6,18,8);cloth.translate(1.5,0,0);const fm=flagMaterial(ft,th,sunDir);
  for(const f of flags){const m=add(new THREE.Mesh(cloth,fm));m.position.set(f.x,4.4,f.z);m.rotation.y=f.a;m.frustumCulled=true;}
  const chrome=new THREE.MeshStandardMaterial({color:0xffffff,...rust(128),envMap:env,roughness:1,metalness:1});
  chrome.map.repeat.set(1,3);
  inst(new THREE.CylinderGeometry(.07,.09,5.4,10),chrome,flags,f=>o.position.set(f.x,2.7,f.z));
  // barriles oxidados (y algunos cromados limpios) junto a meta y controles
  const barrels=[];for(const s of [4,T.LENGTH-4,...T.CHECKPOINTS.map(c=>c-4),...T.CHECKPOINTS.map(c=>c+4)])for(const side of [1,-1])barrels.push(at(s,side*(T.HALF+3)));
  const rm=new THREE.MeshStandardMaterial({color:0xffffff,...rust(),envMap:env,roughness:1,metalness:1});
  inst(new THREE.CylinderGeometry(.48,.48,1.1,16),rm,barrels,b=>{o.position.set(b.x,.55,b.z);o.rotation.y=b.x;});
  const ring=new THREE.TorusGeometry(.49,.035,6,20);ring.rotateX(Math.PI/2);
  inst(ring,rm,barrels.flatMap(b=>[{...b,y:.3},{...b,y:.82}]),b=>o.position.set(b.x,b.y,b.z));
  // llamas
  const quad=new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1,1));
  quad.setAttribute('aPos',new THREE.InstancedBufferAttribute(new Float32Array(barrels.flatMap(b=>[b.x,1.05,b.z])),3));
  quad.setAttribute('aSeed',new THREE.InstancedBufferAttribute(new Float32Array(barrels.map((_,i)=>(i*.618)%1)),1));
  quad.instanceCount=barrels.length;const fire=add(new THREE.Mesh(quad,fireMaterial()));fire.frustumCulled=false;
  // resplandor del fuego en el suelo
  const glow=new THREE.MeshBasicMaterial({color:0xff6a10,map:glowTex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.38});
  const disc=new THREE.PlaneGeometry(7,7);disc.rotateX(-Math.PI/2);
  const g=inst(disc,glow,barrels,b=>o.position.set(b.x,.045,b.z));g.castShadow=false;flat.push(g);
  return {tick(t){uTime.value=t;const k=.34+Math.sin(t*11)*.05+Math.sin(t*17)*.04;glow.opacity=k;},barrels};
}
