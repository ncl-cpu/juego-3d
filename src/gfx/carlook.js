// Coche: luz de borde, oclusión en los bajos, tierra que se acumula y sombra de contacto.
import * as THREE from '../../vendor/three.module.js';
import {blob} from './textures.js';
export function dressCar(model,scene){
  const u={uRim:{value:new THREE.Color(0xffffff)},uDirt:{value:0},uDirtCol:{value:new THREE.Color(0x8a6a44)}};
  const mats=new Set();model.root.traverse(o=>{if(o.isMesh)mats.add(o.material);});
  const body=model.root.children[0],bodyMats=new Set(body.children.map(c=>c.material));
  for(const m of mats){const inBody=bodyMats.has(m);
    m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
      s.vertexShader='varying vec3 vLocal;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLocal=position;');
      s.fragmentShader=`varying vec3 vLocal; uniform vec3 uRim,uDirtCol; uniform float uDirt;
        float cn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float n=dot(i,vec3(1.,57.,113.));
          vec4 a=fract(sin(vec4(n,n+1.,n+57.,n+58.))*43758.5453),b=fract(sin(vec4(n,n+1.,n+57.,n+58.)+113.)*43758.5453);
          return mix(mix(mix(a.x,a.y,f.x),mix(a.z,a.w,f.x),f.y),mix(mix(b.x,b.y,f.x),mix(b.z,b.w,f.x),f.y),f.z);}\n`+s.fragmentShader
        .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
          ${inBody?`float dn=cn(vLocal*7.)*.65+cn(vLocal*23.)*.35;
          float dirt=clamp((dn-.25)*2.2,0.,1.)*clamp((.28-vLocal.y)*2.4+max(-vLocal.z-1.6,0.),0.,1.)*uDirt;
          diffuseColor.rgb=mix(diffuseColor.rgb,uDirtCol,dirt); roughnessFactor=mix(roughnessFactor,.95,dirt); metalnessFactor*=1.-dirt;
          diffuseColor.rgb*=mix(.45,1.,smoothstep(-.34,.08,vLocal.y));`:''}`)
        .replace('#include <opaque_fragment>',`float rim=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),3.);
          outgoingLight+=uRim*rim*.55;
          #include <opaque_fragment>`);
    };
    m.customProgramCacheKey=()=>'car'+inBody;m.needsUpdate=true;
  }
  // sombra de contacto: nada flota
  const geo=new THREE.PlaneGeometry(3.1,6);geo.rotateX(-Math.PI/2);
  const shadow=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:0x000000,alphaMap:blob(),transparent:true,depthWrite:false,opacity:.75,polygonOffset:true,polygonOffsetFactor:-4}));
  scene.add(shadow);
  const f=new THREE.Vector3();
  return {uniforms:u,shadow,
    update(root){f.set(0,0,1).applyQuaternion(root.quaternion);const h=Math.max(0,root.position.y-.58);
      shadow.position.set(root.position.x,.05,root.position.z);shadow.rotation.y=Math.atan2(f.x,f.z);shadow.material.opacity=Math.max(0,.75-h*.4);shadow.scale.setScalar(1+h*.15);}
  };
}
