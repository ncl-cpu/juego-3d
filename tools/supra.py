# Convierte el GLB del Supra (~465k triángulos) a una versión ligera en src/supra-data.js.
# Uso: python3 -I tools/supra.py modelo.glb src/supra-data.js
import sys,json,struct,base64,io,heapq
import numpy as np
from PIL import Image
d=open(sys.argv[1],'rb').read()
n=struct.unpack('<I',d[12:16])[0];J=json.loads(d[20:20+n]);BIN=d[28+n:]
def acc(i):
    a=J['accessors'][i];v=J['bufferViews'][a['bufferView']]
    t={5126:np.float32,5125:np.uint32,5123:np.uint16,5121:np.uint8}[a['componentType']]
    k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];off=v.get('byteOffset',0)+a.get('byteOffset',0);st=v.get('byteStride',0) or k*t().itemsize
    raw=np.frombuffer(BIN,np.uint8,(a['count']-1)*st+k*t().itemsize,off)
    idx=np.arange(a['count'])[:,None]*st+np.arange(k*t().itemsize)
    return raw[idx].copy().view(t).reshape(a['count'],k)
RUEDA={14,15,16,17,18,19,41,42,43,44,45}
S=2.66/2.537
def conv(p): return np.stack([-p[:,0],p[:,2],p[:,1]],1)
grupos={}
prims=[p for m in J['meshes'] for p in m['primitives']]
for i,p in enumerate(prims):
    if i==0: continue
    A=p['attributes'];pos=acc(A['POSITION']).astype(float);nor=acc(A['NORMAL']).astype(float)
    uv=acc(A['TEXCOORD_0']).astype(float) if 'TEXCOORD_0' in A else np.zeros((len(pos),2))
    F=acc(p['indices']).reshape(-1,3).astype(int) if 'indices' in p else np.arange(len(pos)).reshape(-1,3)
    c=pos[F].mean(1);m=p['material'];name=J['materials'][m].get('name') or ''
    w=np.full(len(F),-1)
    # orden del juego: (+x,delante) (-x,delante) (+x,detrás) (-x,detrás)
    if i in RUEDA: w=(c[:,1]<0)*2+(-c[:,0]<0)*1
    cola=('LightA' in name)&(c[:,1]<-1.5)
    for wi in np.unique(w):
        for cc in (False,True):
            sel=(w==wi)&(cola==cc)
            if sel.any(): grupos.setdefault((m,int(wi),cc),[]).append((pos[F[sel]],nor[F[sel]],uv[F[sel]]))
def simplificar(P,N,U,meta):
    # suelda vértices y colapsa aristas por error cuadrático, conservando los atributos del vértice que queda
    key=np.round(np.concatenate([P*2000,U*512,N*3],1)).astype(np.int64)
    _,first,inv=np.unique(np.round(P*1500).astype(np.int64),axis=0,return_index=True,return_inverse=True)
    V=P[first];F=inv.reshape(-1,3)
    F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])]
    a,b,c=V[F[:,0]],V[F[:,1]],V[F[:,2]];nn=np.cross(b-a,c-a);l=np.linalg.norm(nn,axis=1,keepdims=True);nn/=l+1e-12
    pl=np.concatenate([nn,-(nn*a).sum(1,keepdims=True)],1);K=pl[:,:,None]*pl[:,None,:]*(l[:,:,None]+1e-6)
    Q=np.zeros((len(V),4,4))
    for k in range(3): np.add.at(Q,F[:,k],K)
    E=np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1)
    ue,cnt=np.unique(E,axis=0,return_counts=True)
    borde=np.zeros(len(V),bool);borde[ue[cnt==1].ravel()]=True
    Vh=np.concatenate([V,np.ones((len(V),1))],1)
    faces=[list(f) for f in F.tolist()];vf=[set() for _ in V]
    for fi,f in enumerate(faces):
        for v in f: vf[v].add(fi)
    ver=[0]*len(V);Vl=V.tolist()
    def coste(u,v):  # u desaparece en v
        x=Vh[v];c=float(x@(Q[u]+Q[v])@x)
        if borde[u]: c+=(2e-3 if borde[v] else 5e-2)*float(((V[u]-V[v])**2).sum())
        return c+1e-7*float(((V[u]-V[v])**2).sum())
    u_=np.concatenate([ue[:,0],ue[:,1]]);v_=np.concatenate([ue[:,1],ue[:,0]])
    x=Vh[v_];cs=np.einsum('ni,nij,nj->n',x,Q[u_]+Q[v_],x);L=((V[u_]-V[v_])**2).sum(1)
    cs=cs+1e-7*L+np.where(borde[u_],np.where(borde[v_],2e-3,5e-2)*L,0)
    h=list(zip(cs.tolist(),u_.tolist(),v_.tolist(),[0]*len(u_),[0]*len(u_)));heapq.heapify(h)
    vivos=len(faces);meta=max(meta,12)
    while h and vivos>meta:
        _,u,v,a_,b_=heapq.heappop(h)
        if ver[u]!=a_ or ver[v]!=b_ or not vf[u]: continue
        # no voltear triángulos
        mal=False
        for fi in vf[u]:
            f=faces[fi]
            if v in f: continue
            p0,p1,p2=(Vl[i] for i in f);q=[Vl[v] if i==u else Vl[i] for i in f]
            def nr(a,b,c):
                x1,y1,z1=b[0]-a[0],b[1]-a[1],b[2]-a[2];x2,y2,z2=c[0]-a[0],c[1]-a[1],c[2]-a[2]
                return (y1*z2-z1*y2,z1*x2-x1*z2,x1*y2-y1*x2)
            o=nr(p0,p1,p2);m=nr(*q)
            if o[0]*m[0]+o[1]*m[1]+o[2]*m[2]<0: mal=True;break
        if mal: continue
        for fi in list(vf[u]):
            f=faces[fi]
            if v in f:
                for i in f: vf[i].discard(fi)
                vivos-=1
            else:
                f[f.index(u)]=v;vf[v].add(fi)
        vf[u]=set();Q[v]+=Q[u];ver[v]+=1;ver[u]+=1
        vec={i for fi in vf[v] for i in faces[fi]}-{v}
        for w in vec:
            heapq.heappush(h,(coste(v,w),v,w,ver[v],ver[w]));heapq.heappush(h,(coste(w,v),w,v,ver[w],ver[v]))
    vivas=sorted(set().union(*vf))
    # atributos por esquina: el del vértice original en esa posición más parecido a la cara
    por={}
    for i,v in enumerate(inv.tolist()): por.setdefault(v,[]).append(i)
    op,on,ou=[],[],[]
    for fi in vivas:
        f=faces[fi];p=V[f];fn=np.cross(p[1]-p[0],p[2]-p[0]);fn/=np.linalg.norm(fn)+1e-12
        cu=None
        for v in f:
            cand=por[v];nc=N[cand]
            sc=nc@fn
            if cu is not None: sc=sc-((U[cand]-cu)**2).sum(1)*4
            k=cand[int(np.argmax(sc))];cu=U[k] if cu is None else cu
            op.append(V[v]);on.append(N[k] if N[k]@fn>.5 else fn);ou.append(U[k])
    return np.array(op),np.array(on),np.array(ou)
total=sum(len(x[0]) for g in grupos.values() for x in g)
out=[]
for (m,w,cola),g in grupos.items():
    P=np.concatenate([x[0] for x in g]).reshape(-1,3);N=np.concatenate([x[1] for x in g]).reshape(-1,3);U=np.concatenate([x[2] for x in g]).reshape(-1,2)
    nt=len(P)//3;meta=min(nt,int(nt*48000/total)+150)
    P,N,U=simplificar(P,N,U,meta)
    P=conv(P)*S;N=conv(N)
    P[:,2]-=.038
    if w>=0:
        c=(P.min(0)+P.max(0))/2
        P=(P-np.array([c[0],.234,1.33 if w<2 else -1.33]))*np.array([1,1.08,1.08])
    else: P[:,1]-=.474
    reg=np.concatenate([np.round(P*8000),np.round(N*127),np.round(U*2048)],1).astype(np.int32)
    u,inv=np.unique(reg,axis=0,return_inverse=True)
    b=lambda a: base64.b64encode(a.tobytes()).decode()
    out.append(dict(m=m,w=w,c=int(cola),p=b(u[:,:3].astype('<i2')),n=b(u[:,3:6].astype(np.int8)),u=b(np.clip(u[:,6:],-32768,32767).astype('<i2')),
        i=b(inv.astype('<u4' if len(u)>65535 else '<u2')),g=int(len(u)>65535)))
    print(m,w,cola,nt,'->',len(inv)//3,flush=True)
mats=[]
for m in J['materials']:
    q=m.get('pbrMetallicRoughness',{});t=q.get('baseColorTexture');img=None
    if t:
        im=J['images'][J['textures'][t['index']]['source']];v=J['bufferViews'][im['bufferView']]
        I=Image.open(io.BytesIO(BIN[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']])).convert('RGBA');I.thumbnail((256,256))
        o=io.BytesIO();I.save(o,'PNG',optimize=True);img='data:image/png;base64,'+base64.b64encode(o.getvalue()).decode()
    mats.append(dict(c=q.get('baseColorFactor',[1,1,1,1]),m=q.get('metallicFactor',1),r=q.get('roughnessFactor',1),b=int(m.get('alphaMode')=='BLEND'),t=img))
open(sys.argv[2],'w').write('// "Toyota Supra MK4 Custom" de blakebella, CC BY-NC-SA 4.0 (simplificado). Ver CREDITOS.md.\nexport default '+json.dumps(dict(mats=mats,partes=out),separators=(',',':'))+';\n')
