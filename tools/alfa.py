# Convierte el GLB del Alfa Romeo 155 V6 TI a src/alfa-data.js (mismo formato que el Supra).
# Uso: python3 -I tools/alfa.py modelo.glb src/alfa-data.js
import sys,json,struct,base64,io,heapq,os
import numpy as np
from PIL import Image
d=open(sys.argv[1],'rb').read()
n=struct.unpack('<I',d[12:16])[0];J=json.loads(d[20:20+n]);BIN=d[28+n:]
# reutiliza el lector de datos y el simplificador de supra.py
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'supra.py')).read()
exec(src[src.index('def acc(i):'):src.index('RUEDA=')])
exec(src[src.index('def simplificar'):src.index('total=sum')])
def local(nd):
    if 'matrix' in nd: return np.array(nd['matrix']).reshape(4,4).T
    T=np.eye(4);x,y,z,w=nd.get('rotation',[0,0,0,1])
    R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
    T[:3,:3]=R*nd.get('scale',[1,1,1]);T[:3,3]=nd.get('translation',[0,0,0]);return T
# orden del juego: (+x,delante) (-x,delante) (+x,detrás) (-x,detrás)
RUEDAS={'WHEEL_LF':0,'WHEEL_RF':1,'WHEEL_LR':2,'WHEEL_RR':3}
S=2.66/2.941;ZC=-.009;YB=.578
grupos={}
def rec(i,M,w):
    nd=J['nodes'][i];name=nd.get('name','')
    if name=='COCKPIT_HR': return
    M=M@local(nd);w=RUEDAS.get(name,w)
    if 'mesh' in nd:
        for p in J['meshes'][nd['mesh']]['primitives']:
            A=p['attributes'];pos=acc(A['POSITION']).astype(float)@M[:3,:3].T+M[:3,3]
            nor=acc(A['NORMAL']).astype(float)@np.linalg.inv(M[:3,:3]);nor/=np.linalg.norm(nor,axis=1,keepdims=True)+1e-12
            uv=acc(A['TEXCOORD_0']).astype(float) if 'TEXCOORD_0' in A else np.zeros((len(pos),2))
            F=acc(p['indices']).reshape(-1,3).astype(int)
            if np.linalg.det(M[:3,:3])<0: F=F[:,[0,2,1]]
            m=p['material'];cola=J['materials'][m]['name']=='Tail_Lights'
            grupos.setdefault((m,w,cola),[]).append((pos[F],nor[F],uv[F]))
    for c in nd.get('children',[]): rec(c,M,w)
for r in J['scenes'][0]['nodes']: rec(r,np.eye(4),-1)
total=sum(len(x[0]) for g in grupos.values() for x in g)
out=[];usados={}
b=lambda a: base64.b64encode(a.tobytes()).decode()
for (m,w,cola),g in grupos.items():
    P=np.concatenate([x[0] for x in g]).reshape(-1,3);N=np.concatenate([x[1] for x in g]).reshape(-1,3);U=np.concatenate([x[2] for x in g]).reshape(-1,2)
    nt=len(P)//3;meta=min(nt,int(nt*42000/total)+150)
    P,N,U=simplificar(P,N,U,meta)
    P=(P-[0,0,ZC])*S
    if w>=0:
        c=(P.min(0)+P.max(0))/2;P=P-np.array([c[0],.338,1.33 if w<2 else -1.33])
    else: P=P-[0,YB,0]
    reg=np.concatenate([np.round(P*8000),np.round(N*127),np.round(U*2048)],1).astype(np.int32)
    u,inv=np.unique(reg,axis=0,return_inverse=True)
    mi=usados.setdefault(m,len(usados))
    out.append(dict(m=mi,w=w,c=int(cola),p=b(u[:,:3].astype('<i2')),n=b(u[:,3:6].astype(np.int8)),u=b(np.clip(u[:,6:],-32768,32767).astype('<i2')),
        i=b(inv.astype('<u4' if len(u)>65535 else '<u2')),g=int(len(u)>65535)))
    print(J['materials'][m]['name'],w,nt,'->',len(inv)//3,flush=True)
mats=[]
for m in usados:
    m=J['materials'][m];q=m.get('pbrMetallicRoughness',{});t=q.get('baseColorTexture');img=None;blend=m.get('alphaMode')=='BLEND'
    if t:
        im=J['images'][J['textures'][t['index']]['source']];v=J['bufferViews'][im['bufferView']]
        I=Image.open(io.BytesIO(BIN[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']])).convert('RGBA')
        lado=1024 if m['name']=='Carpaint' else 256;I.thumbnail((lado,lado));o=io.BytesIO()
        if blend: I.save(o,'PNG',optimize=True);tipo='png'
        else: I.convert('RGB').save(o,'JPEG',quality=85);tipo='jpeg'
        img='data:image/%s;base64,'%tipo+base64.b64encode(o.getvalue()).decode()
    mats.append(dict(c=q.get('baseColorFactor',[1,1,1,1]),m=min(q.get('metallicFactor',1),.5),r=q.get('roughnessFactor',1),b=int(blend),t=img))
open(sys.argv[2],'w').write('// "AC - Alfa Romeo 155 V6 TI" de D3DARTM (Sketchfab), licencia Sketchfab Standard (simplificado). Ver CREDITOS.md.\nexport default '+json.dumps(dict(mats=mats,partes=out),separators=(',',':'))+';\n')
