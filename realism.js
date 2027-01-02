/* The realistic renderer: generated PBR maps, wet and weathered surfaces, translucency and rim light,
   planar reflections, water and caustics, rain and storm light, and the screen pipeline
   (ambient occlusion, volumetric fog, bloom, ACES tone mapping and colour grade).
   Visual only: nothing here changes how the game plays. */
import * as THREE from 'three';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';

const V3=THREE.Vector3, C=THREE.Color;
const blank=new THREE.DataTexture(new Uint8Array([128,128,128,255]),1,1);blank.needsUpdate=true;

/* ---------- uniforms shared by every surface ---------- */
export const U={
  time:{value:0}, wet:{value:0}, rimColor:{value:new C(0x9fbcff)},
  refl:{value:blank}, reflMat:{value:new THREE.Matrix4()}, reflOn:{value:0},
  water:{value:[new THREE.Vector4(),new THREE.Vector4(),new THREE.Vector4()]}, waters:{value:0}
};

/* ---------- generated maps (drawn once by the GPU) ---------- */
const KINDS=['sand','rock','stone','wood','cloth','leather','metal','skin','clay'];
const MAPS=Object.fromEntries(KINDS.map(k=>[k,{a:{value:blank},n:{value:blank},o:{value:blank}}]));

const NOISE=`
float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p,float per){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 a=mod(i,per),b=mod(i+1.,per);
  return mix(mix(hs(a),hs(vec2(b.x,a.y)),f.x),mix(hs(vec2(a.x,b.y)),hs(b),f.x),f.y);}
float fbm(vec2 u,float per){float s=0.,a=.5;for(int k=0;k<5;k++){s+=a*vn(u*per,per);per*=2.;a*=.5;}return s;}
/* cell walls: thin branching lines for cracks and grain */
vec2 cells(vec2 u,float per){vec2 p=u*per,i=floor(p),f=fract(p);float a=9.,b=9.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),c=mod(i+g,per);vec2 o=vec2(hs(c),hs(c+7.7));float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}
  return vec2(a,b-a);}`;

const HEIGHT={
  sand:`float H(vec2 u){vec2 c=cells(u,28.);float peb=smoothstep(.34,.08,c.x)*step(.8,hs(floor(u*28.)));
    float rip=sin((u.y*11.+fbm(u,4.)*3.4)*6.28318)*.045*fbm(u+.7,3.)*2.;return .35+fbm(u,6.)*.4+rip+peb*.28+vn(u*220.,220.)*.14;}`,
  rock:`float H(vec2 u){vec2 w=u+(vec2(fbm(u,5.),fbm(u+.37,5.))-.5)*.14;float crack=smoothstep(.0,.09,cells(w,5.).y),fine=smoothstep(.0,.06,cells(w,13.).y);
    return fbm(u,4.)*.75+crack*.28+fine*.09+fbm(u,24.)*.22-.12;}`,
  stone:`float H(vec2 u){float row=floor(u.y*6.),x=u.x*4.+mod(row,2.)*.5+hs(vec2(row,3.))*.3;vec2 f=vec2(fract(x),fract(u.y*6.));
    float e=min(min(f.x,1.-f.x)*1.5,min(f.y,1.-f.y));float block=smoothstep(.0,.13,e+(fbm(u,16.)-.5)*.16);
    float crack=smoothstep(.0,.05,cells(u+(fbm(u,7.)-.5)*.1,6.).y);return block*(.55+fbm(u,8.)*.45)*(.82+.18*crack)+fbm(u,40.)*.12;}`,
  wood:`float H(vec2 u){float pl=floor(u.x*5.);vec2 f=vec2(fract(u.x*5.),u.y);float grain=vn(vec2(u.x*90.+fbm(u,3.)*9.,u.y*5.),5.)*.5+vn(vec2(u.x*240.,u.y*12.),12.)*.25;
    float gap=smoothstep(.0,.07,min(f.x,1.-f.x));float knot=smoothstep(.16,.02,cells(u,4.).x);return gap*(.45+grain*.55+hs(vec2(pl,1.))*.12)-knot*.2;}`,
  cloth:`float H(vec2 u){vec2 p=u*96.;float w=step(1.,mod(floor(p.x)+floor(p.y),2.));float t=mix(sin(fract(p.x)*3.14159),sin(fract(p.y)*3.14159),w);
    return t*.5+fbm(u,8.)*.35+vn(vec2(u.x*200.,u.y*12.),12.)*.12;}`,
  leather:`float H(vec2 u){vec2 c=cells(u,22.);return smoothstep(.0,.3,c.y)*.45+fbm(u,6.)*.5+vn(u*150.,150.)*.08;}`,
  metal:`float H(vec2 u){float dent=1.-smoothstep(.0,.7,cells(u,9.).x);float scratch=smoothstep(.93,1.,vn(vec2(u.x*6.+u.y*60.,u.y*3.),3.));
    float pit=smoothstep(.55,.75,fbm(u,7.))*vn(u*120.,120.);return .5+dent*.16-scratch*.18-pit*.22;}`,
  skin:`float H(vec2 u){vec2 c=cells(u,46.);return smoothstep(.0,.35,c.y)*.08+fbm(u,10.)*.6+vn(u*190.,190.)*.12+.1;}`,
  clay:`float H(vec2 u){return .4+fbm(u,5.)*.4+vn(u*90.,90.)*.1-smoothstep(.05,.0,cells(u+(fbm(u,9.)-.5)*.08,4.).y)*.3;}`
};
/* albedo multiplier (1.0 = unchanged), roughness, metalness */
const LOOK={
  sand:`vec3 t=vec3(.78+h*.38)*mix(vec3(1.07,.98,.9),vec3(.95,1.,1.04),fbm(u+.2,3.));float ro=.93-h*.08,me=0.;`,
  rock:`vec3 t=vec3(.55+h*.66)*mix(vec3(1.12,.99,.86),vec3(.88,.96,1.06),smoothstep(.35,.65,fbm(u+.6,3.)));t*=1.-smoothstep(.55,.7,fbm(u+.11,6.))*.22;float ro=.88-fbm(u,9.)*.18,me=0.;`,
  stone:`float row=floor(u.y*6.);vec3 t=vec3(.5+h*.62)*(.86+.28*hs(vec2(floor(u.x*4.+mod(row,2.)*.5+hs(vec2(row,3.))*.3),row)));t*=1.-smoothstep(.52,.72,fbm(u+.4,4.))*.25;float ro=.9-fbm(u,11.)*.16,me=0.;`,
  wood:`vec3 t=vec3(.45+h*.85)*mix(vec3(1.08,.98,.9),vec3(.9,.92,.96),fbm(u,2.));float ro=.82-h*.2,me=0.;`,
  cloth:`vec3 t=vec3(.74+h*.4)*(1.-smoothstep(.48,.72,fbm(u+.3,4.))*.26);float ro=.93,me=0.;`,
  leather:`vec3 t=vec3(.66+h*.55)*(1.-smoothstep(.5,.75,fbm(u+.8,5.))*.2);float ro=.66-smoothstep(.45,.75,fbm(u,4.))*.2,me=0.;`,
  metal:`float rust=smoothstep(.5,.66,fbm(u+.31,4.)*.75+fbm(u,22.)*.3);vec3 t=mix(vec3(.95+h*.12),vec3(.74,.40,.22)*(.55+vn(u*130.,130.)*.7),rust);
    float ro=mix(.2+vn(u*40.,40.)*.14+(1.-h)*.2,.92,rust),me=mix(1.,.12,rust);`,
  skin:`vec3 t=vec3(.93+h*.14)*mix(vec3(1.),vec3(1.08,.9,.86),smoothstep(.5,.72,fbm(u+.5,5.)));t*=1.-step(.92,hs(floor(u*130.)))*.1;float ro=.5+fbm(u,12.)*.18,me=0.;`,
  clay:`vec3 t=vec3(.7+h*.55);float ro=.72+fbm(u,8.)*.2,me=0.;`
};
const STRENGTH={sand:2.2,rock:4.2,stone:4.5,wood:2.6,cloth:1.5,leather:1.6,metal:1.4,skin:1.1,clay:2};

export function initMaps(renderer,size=512){
  const scene=new THREE.Scene(),cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2));scene.add(quad);
  const vert='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const bake=(frag,n)=>{const rt=new THREE.WebGLRenderTarget(n,n,{depthBuffer:false,wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,generateMipmaps:true,
      minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,anisotropy:4});
    quad.material=new THREE.ShaderMaterial({vertexShader:vert,fragmentShader:'varying vec2 u;'+NOISE+frag,depthTest:false});
    renderer.setRenderTarget(rt);renderer.render(scene,cam);quad.material.dispose();return rt.texture};
  for(const k of KINDS){const n=k==='skin'||k==='leather'||k==='clay'?size/2:size,h=HEIGHT[k],e=(1/n).toFixed(6);
    MAPS[k].a.value=bake(h+`void main(){float h=clamp(H(u),0.,1.);${LOOK[k]}gl_FragColor=vec4(clamp(t*.5,0.,1.),h);}`,n);
    MAPS[k].n.value=bake(h+`void main(){float dx=H(fract(u+vec2(${e},0.)))-H(fract(u-vec2(${e},0.))),dy=H(fract(u+vec2(0.,${e})))-H(fract(u-vec2(0.,${e})));
      vec3 v=normalize(vec3(-dx*${STRENGTH[k].toFixed(2)},-dy*${STRENGTH[k].toFixed(2)},.12));gl_FragColor=vec4(v*.5+.5,1.);}`,n);
    MAPS[k].o.value=bake(h+`void main(){float h=H(u),a=0.;for(int i=0;i<8;i++){float g=float(i)*.785398;a+=H(fract(u+vec2(cos(g),sin(g))*.022));}a/=8.;
      float ao=clamp(1.-(a-h)*2.6,.25,1.);${LOOK[k]}gl_FragColor=vec4(ao,ro,me,1.);}`,n);
  }
  renderer.setRenderTarget(null);
}

/* ---------- the surface shader ---------- */
/* per kind: tiles per metre, bump, translucency, rim, how much it takes rain */
const SURF={
  sand:{map:'sand',s:.28,bump:.9,rim:.04,wet:1,ground:1},
  rock:{map:'rock',s:.32,bump:1.15,rim:.2,wet:.5},
  stone:{map:'stone',s:.36,bump:1.1,rim:.16,wet:.8},
  wood:{map:'wood',s:.7,bump:.8,rim:.18,wet:.75},
  cloth:{map:'cloth',s:.8,bump:.6,sss:.55,rim:.25,wet:.45},
  clay:{map:'clay',s:1.1,bump:.7,rim:.25,wet:.8},
  metal:{map:'metal',s:1.4,bump:.5,rim:.3,wet:.6,metal:1},
  leaf:{map:null,s:1,sss:1.1,rim:.2,wet:.7},
  /* characters: the pattern is pinned to the body, not the world */
  skin:{map:'skin',s:13,bump:.13,sss:.5,rim:.5,wet:.16,body:1},
  /* photographed skin and woven robes carry their own colour, so nothing is painted over them */
  flesh:{sss:.42,rim:.3,wet:.03,body:1},
  fabric:{sss:.14,rim:.45,wet:.5,body:1},
  wear:{map:'cloth',s:2.6,bump:.55,sss:.18,rim:.6,wet:.5,body:1},
  leather:{map:'leather',s:4,bump:.6,rim:.55,wet:.6,body:1},
  armor:{map:'metal',s:2.2,bump:.6,rim:.25,wet:.25,metal:1,body:1},
  hair:{map:null,s:1,sss:.35,rim:.45,wet:.12,body:1},
  mountain:{map:'rock',s:.028,bump:2.2,rim:.08,wet:.2}
};
const f=v=>(v||0).toFixed(3);
export function surface(mat,kind){
  if(mat.userData.surf)return mat;
  const K=SURF[kind];if(!K)return mat;mat.userData.surf=kind;
  if(mat.normalMap){mat.normalMap=null}if(mat.bumpMap){mat.bumpMap=null}
  if(K.metal){mat.userData.metal0??=mat.metalness;mat.metalness=Math.max(mat.metalness,.7)}
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{uTime:U.time,uWet:U.wet,uRim:U.rimColor,uRefl:U.refl,uReflMat:U.reflMat,uReflOn:U.reflOn,uWater:U.water,uWaters:U.waters});
    if(K.map)Object.assign(s.uniforms,{tA:MAPS[K.map].a,tN:MAPS[K.map].n,tO:MAPS[K.map].o});
    s.vertexShader='varying vec3 vSP,vSN,vW;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      {vec4 wp=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      wp=instanceMatrix*wp;
      #endif
      wp=modelMatrix*wp;vW=wp.xyz;
      ${K.body?'vSP=position;vSN=normal;':`vSP=wp.xyz;vec3 on=objectNormal;
      #ifdef USE_INSTANCING
      on=mat3(instanceMatrix)*on;
      #endif
      vSN=normalize(mat3(modelMatrix)*on);`}}`);
    s.fragmentShader=`varying vec3 vSP,vSN,vW;uniform float uTime,uWet,uReflOn;uniform vec3 uRim;uniform sampler2D uRefl;uniform mat4 uReflMat;uniform vec4 uWater[3];uniform int uWaters;
      ${K.map?'uniform sampler2D tA,tN,tO;':''}${K.body?'uniform mat3 normalMatrix;':''}
      float rh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float rn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(rh(i),rh(i+vec2(1,0)),f.x),mix(rh(i+vec2(0,1)),rh(i+1.),f.x),f.y);}
      /* rings spreading where drops land */
      vec2 ripples(vec2 p){vec2 sum=vec2(0.);for(int k=0;k<2;k++){vec2 q=p*(1.7+float(k)*.6)+float(k)*7.3,i=floor(q),f=fract(q)-.5;
        float t=fract(uTime*(1.1+float(k)*.23)+rh(i));vec2 d=f-(vec2(rh(i+3.),rh(i+9.))-.5)*.4;float r=length(d),x=(r-t*.45)*34.;
        sum+=d/max(r,.001)*sin(x)*exp(-x*x*.12)*(1.-t);}return sum;}
      float caustic(vec2 p){float v=1.;for(int k=0;k<2;k++){vec2 q=p*(1.3+float(k)*.7)+vec2(uTime*.35,uTime*.27)*(k==0?1.:-1.);q+=vec2(rn(q*1.3+uTime*.2),rn(q*1.3+5.-uTime*.2))*.9;
        v*=1.-abs(rn(q)-.5)*2.;}return pow(v,5.)*3.2;}
      `+s.fragmentShader
    .replace('#include <map_fragment>',`#include <map_fragment>
      vec3 sn=normalize(vSN)*(gl_FrontFacing?1.:-1.),bw=pow(abs(sn),vec3(4.));bw/=bw.x+bw.y+bw.z;
      vec3 sp=vSP*${f(K.s)};
      ${K.map?`#ifdef TRIPLANAR
      vec4 tx=texture2D(tA,sp.zy),ty=texture2D(tA,sp.xz),tz=texture2D(tA,sp.xy);vec4 sa=tx*bw.x+ty*bw.y+tz*bw.z;
      vec3 orm=texture2D(tO,sp.zy).rgb*bw.x+texture2D(tO,sp.xz).rgb*bw.y+texture2D(tO,sp.xy).rgb*bw.z;
      #else
      vec2 su=bw.y>bw.x&&bw.y>bw.z?sp.xz:bw.x>bw.z?sp.zy:sp.xy;
      vec4 sa=texture2D(tA,su);vec3 orm=texture2D(tO,su).rgb;
      #endif
      diffuseColor.rgb*=sa.rgb*2.;`:'vec3 orm=vec3(1.,.7,0.);'}
      ${K.body?'':'diffuseColor.rgb*=.82+.36*rn(vW.xz*.21+vW.y*.17)*.6+.36*rn(vW.xz*.83-vW.y*.6)*.4;'}
      float cavity=orm.r;
      ${kind==='fabric'?'if(!gl_FrontFacing)diffuseColor.rgb*=.38;':''}
      ${K.body||K.ground?'':'cavity*=mix(.76,1.,smoothstep(0.,.75,vW.y));'}
      /* rain: darken, gloss, and pool in the low places of flat ground */
      float wet=uWet*${f(K.wet)},pool=0.;
      vec3 gn=normalize(cross(dFdx(vW),dFdy(vW)));
      ${K.ground?'if(abs(gn.y)>.92&&vW.y<.2){float n=rn(vW.xz*.16)*.65+rn(vW.xz*.55)*.35;pool=smoothstep(.54,.64,n)*uWet;}':''}
      diffuseColor.rgb*=1.-.42*wet-.25*pool;
      float under=0.;for(int i=0;i<3;i++){if(i<uWaters){vec4 r=uWater[i];if(vW.x>r.x&&vW.x<r.z&&vW.z>r.y&&vW.z<r.w&&vW.y<.12)under=1.;}}
      if(under>0.){pool=0.;diffuseColor.rgb*=vec3(.62,.78,.8);}`)
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      ${K.map?'roughnessFactor=clamp(orm.g'+(K.metal?'':'*(.55+.5*roughness)')+',.06,1.);':''}
      roughnessFactor=mix(roughnessFactor,roughnessFactor*.46,wet);roughnessFactor=mix(roughnessFactor,.04,pool);`)
    .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
      ${K.metal?'metalnessFactor*=orm.b;':''}`)
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      {${K.map?`
      #ifdef TRIPLANAR
      vec3 nx=texture2D(tN,sp.zy).xyz*2.-1.,ny=texture2D(tN,sp.xz).xyz*2.-1.,nz=texture2D(tN,sp.xy).xyz*2.-1.;
      vec3 dn=vec3(0.,nx.y,nx.x)*bw.x+vec3(ny.x,0.,ny.y)*bw.y+vec3(nz.x,nz.y,0.)*bw.z;
      #else
      vec3 tn=texture2D(tN,su).xyz*2.-1.;vec3 dn=bw.y>bw.x&&bw.y>bw.z?vec3(tn.x,0.,tn.y):bw.x>bw.z?vec3(0.,tn.y,tn.x):vec3(tn.x,tn.y,0.);
      #endif
      dn*=${f(K.bump)}*(1.-pool);`:'vec3 dn=vec3(0.);'}
      ${K.ground?'if(pool>.01||under>0.){vec2 rp=ripples(vW.xz)*pool*.5;dn.xz+=rp;}':''}
      normal=normalize(normal+${K.body?'normalMatrix':'mat3(viewMatrix)'}*dn);}`)
    .replace('#include <aomap_fragment>',`#include <aomap_fragment>
      reflectedLight.indirectDiffuse*=cavity*cavity;reflectedLight.indirectSpecular*=cavity;reflectedLight.directDiffuse*=mix(1.,cavity,.55);`)
    .replace('#include <opaque_fragment>',`
      {vec3 V=normalize(vViewPosition);float nv=clamp(dot(normal,V),0.,1.),fr=pow(1.-nv,3.);
      #if NUM_DIR_LIGHTS > 0
      vec3 L=directionalLights[0].direction,sc=directionalLights[0].color;float back=clamp(dot(-V,L),0.,1.);
      /* light coming through thin things */
      outgoingLight+=diffuseColor.rgb*sc*${f(K.sss)}*(pow(back,3.)*.55+clamp(-dot(normal,L),0.,1.)*.2)*${kind==='skin'||kind==='flesh'?'vec3(1.,.36,.22)':'vec3(1.)'};
      ${kind==='skin'||kind==='flesh'?'outgoingLight+=diffuseColor.rgb*sc*vec3(.16,.03,.02)*pow(1.-clamp(abs(dot(normal,L)),0.,1.),3.);':''}
      /* a thin cold edge, strongest against the light */
      outgoingLight+=uRim*fr*${f(K.rim)}*(.22+back*1.1)*cavity*(.4+.6*length(sc)*.35);
      if(under>0.)outgoingLight+=sc*caustic(vW.xz)*diffuseColor.rgb*.9;
      #endif
      ${K.ground?`if(pool>.01&&uReflOn>.5){vec4 rc=uReflMat*vec4(vW,1.);vec3 wn=(vec4(normal,0.)*viewMatrix).xyz;
        vec3 rf=texture2DProj(uRefl,rc+vec4(wn.xz*rc.w*.035,0.,0.)).rgb;float fw=.1+.9*pow(1.-nv,4.);outgoingLight=mix(outgoingLight,rf,clamp(pool*fw*1.25,0.,.92));}`:''}
      }
      #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey=()=>'real-'+kind;mat.needsUpdate=true;return mat;
}

/* water: moving normals, the world mirrored in it, clear when looked straight into */
export function water(mat){
  if(mat.userData.surf)return mat;mat.userData.surf='water';
  mat.color.set(0x23454a);mat.roughness=.05;mat.metalness=0;mat.transparent=true;mat.opacity=1;mat.depthWrite=false;mat.map=null;mat.normalMap=null;
  mat.onBeforeCompile=s=>{Object.assign(s.uniforms,{uTime:U.time,uWet:U.wet,uRefl:U.refl,uReflMat:U.reflMat,uReflOn:U.reflOn});
    s.vertexShader='varying vec3 vW;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n vW=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader=`varying vec3 vW;uniform float uTime,uWet,uReflOn;uniform sampler2D uRefl;uniform mat4 uReflMat;
      float rh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float rn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(rh(i),rh(i+vec2(1,0)),f.x),mix(rh(i+vec2(0,1)),rh(i+1.),f.x),f.y);}
      float wave(vec2 p){return rn(p*.9+vec2(uTime*.55,uTime*.18))*.55+rn(p*2.3-vec2(uTime*.3,uTime*.7))*.3+rn(p*5.+uTime*.9)*.15;}
      `+s.fragmentShader
    .replace('#include <normal_fragment_maps>',`{vec2 p=vW.xz;float e=.08,h=wave(p);vec3 wn=normalize(vec3((h-wave(p+vec2(e,0.)))*1.7,1.,(h-wave(p+vec2(0.,e)))*1.7));
      vec2 q=p*1.9,i=floor(q),f=fract(q)-.5;float t=fract(uTime*1.2+rh(i)),r=length(f-(vec2(rh(i+3.),rh(i+9.))-.5)*.4),x=(r-t*.45)*30.;
      wn.xz+=normalize(f+.001)*sin(x)*exp(-x*x*.12)*(1.-t)*.5*uWet;normal=normalize(mat3(viewMatrix)*wn);}`)
    .replace('#include <opaque_fragment>',`
      {vec3 V=normalize(vViewPosition);float nv=clamp(dot(normal,V),0.,1.),fw=.04+.96*pow(1.-nv,4.);vec3 wn=(vec4(normal,0.)*viewMatrix).xyz;
      if(uReflOn>.5){vec4 rc=uReflMat*vec4(vW,1.);vec3 rf=texture2DProj(uRefl,rc+vec4(wn.xz*rc.w*.06,0.,0.)).rgb;outgoingLight=mix(outgoingLight,rf,clamp(fw*1.5+.12,0.,1.));}
      diffuseColor.a=clamp(.34+fw*1.2,0.,.94);}
      #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey=()=>'real-water';mat.needsUpdate=true;return mat;
}

/* ---------- give every mesh already in the world a real material ---------- */
const converted=new WeakMap();
function toStandard(m){let n=converted.get(m);if(n)return n;
  n=new THREE.MeshStandardMaterial({color:m.color,map:m.map,side:m.side,vertexColors:m.vertexColors,alphaTest:m.alphaTest,transparent:m.transparent,opacity:m.opacity,roughness:.85});
  if(m.emissive)n.emissive.copy(m.emissive);converted.set(m,n);return n}
const hsl={};
function kindOf(o,m,T){
  if(m.alphaTest>0&&!(T&&m.map===T.banner))return 'leaf';
  if(T&&m.map){if(m.map===T.sand)return 'sand';if(m.map===T.rock)return m.roughness<.7?'clay':'rock';if(m.map===T.blocks)return 'stone';
    if(m.map===T.cloth||m.map===T.banner)return 'cloth';if(m.map===T.wood)return 'wood'}
  if(m.metalness>.5)return 'metal';
  if(o.geometry.type==='CircleGeometry'&&o.geometry.parameters.radius>=20)return 'sand';
  m.color.getHSL(hsl,THREE.SRGBColorSpace);
  if(hsl.h>.19&&hsl.h<.45&&hsl.s>.18)return 'leaf';
  if(hsl.h<.12&&hsl.l<.38&&hsl.s>.2)return 'wood';
  if(m.side===THREE.DoubleSide||hsl.s>.55&&(hsl.h>.92||hsl.h<.04||hsl.h>.55&&hsl.h<.85))return 'cloth';
  return hsl.l>.55?'stone':'rock'}
const waterMeshes=[],heavy=[];
export function adopt(scene,T){
  waterMeshes.length=0;heavy.length=0;const rects=[];
  /* crowds drawn thousands of triangles at a time are left out of the mirror */
  scene.traverse(o=>{if(o.isInstancedMesh){const g=o.geometry;if((g.index?g.index.count:g.attributes.position.count)/3*o.count>15000)heavy.push(o)}});
  scene.traverse(o=>{
    if(!o.isMesh||o.isSkinnedMesh||o.userData.distant||Array.isArray(o.material))return;let m=o.material;
    if(m.isMeshToonMaterial||m.isMeshLambertMaterial){m=o.material=toStandard(m)}
    if(!m.isMeshStandardMaterial)return;
    if(m.userData.kind){surface(m,m.userData.kind);return}
    if(m.userData.surf==='water'){}
    else if(m.userData.surf)return;
    else{m.color.getHSL(hsl,THREE.SRGBColorSpace);
      const flat=o.geometry.parameters&&(o.geometry.parameters.height<=.15);
      if(flat&&hsl.h>.45&&hsl.h<.66&&hsl.s>.15)water(m);
      else{if(m.emissiveIntensity>.8&&m.emissive.getHex())return;if(m.transparent&&m.opacity<.99)return;surface(m,kindOf(o,m,T));return}}
    let v=o,vis=true;while(v){vis=vis&&v.visible;v=v.parent}
    if(vis&&rects.length<3){const b=new THREE.Box3().setFromObject(o);rects.push(b);o.userData.water=true;waterMeshes.push(o)}
  });
  rects.forEach((b,i)=>U.water.value[i].set(b.min.x,b.min.z,b.max.x,b.max.z));U.waters.value=rects.length;
}

/* ---------- planar reflection ---------- */
function Mirror(){
  const rt=new THREE.WebGLRenderTarget(512,512,{type:THREE.HalfFloatType});
  const cam=new THREE.PerspectiveCamera(),plane=new THREE.Plane(),n=new V3(0,1,0),clip=new THREE.Vector4(),q=new THREE.Vector4(),pos=new V3(),look=new V3(),rot=new THREE.Matrix4(),p0=new V3();
  return {size(w,h){rt.setSize(Math.max(2,w|0),Math.max(2,h|0))},
    render(renderer,scene,view,height){
      pos.setFromMatrixPosition(view.matrixWorld);if(pos.y<=height+.05){U.reflOn.value=0;return}
      rot.extractRotation(view.matrixWorld);look.set(0,0,-1).applyMatrix4(rot).add(pos);
      p0.set(0,height,0);
      cam.position.set(pos.x,2*height-pos.y,pos.z);look.y=2*height-look.y;cam.up.set(0,1,0).applyMatrix4(rot);cam.up.y*=-1;cam.lookAt(look);
      cam.far=view.far;cam.updateMatrixWorld();cam.projectionMatrix.copy(view.projectionMatrix);
      U.reflMat.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
      /* slant the near plane so nothing below the mirror gets into it */
      plane.setFromNormalAndCoplanarPoint(n,p0).applyMatrix4(cam.matrixWorldInverse);clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
      const e=cam.projectionMatrix.elements;q.set((Math.sign(clip.x)+e[8])/e[0],(Math.sign(clip.y)+e[9])/e[5],-1,(1+e[10])/e[14]);clip.multiplyScalar(2/clip.dot(q));
      e[2]=clip.x;e[6]=clip.y;e[10]=clip.z+1-.003;e[14]=clip.w;
      const auto=renderer.shadowMap.autoUpdate,old=renderer.getRenderTarget();
      U.refl.value=blank;U.reflOn.value=0;renderer.shadowMap.autoUpdate=false;
      const hidden=waterMeshes.concat(heavy).filter(o=>o.visible);hidden.forEach(o=>o.visible=false);
      renderer.setRenderTarget(rt);renderer.clear();renderer.render(scene,cam);renderer.setRenderTarget(old);
      hidden.forEach(o=>o.visible=true);renderer.shadowMap.autoUpdate=auto;U.refl.value=rt.texture;U.reflOn.value=1;
    }}}

/* ---------- rain ---------- */
function Rain(scene){
  const N=7000,base=new THREE.PlaneGeometry(1,1),g=new THREE.InstancedBufferGeometry();g.index=base.index;g.attributes.position=base.attributes.position;
  const seed=new Float32Array(N*3);for(let i=0;i<N*3;i++)seed[i]=Math.random();
  g.setAttribute('seed',new THREE.InstancedBufferAttribute(seed,3));
  const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uTime:U.time,uEye:{value:new V3()},uLight:{value:1}},
    vertexShader:`attribute vec3 seed;uniform float uTime;uniform vec3 uEye;varying float a;
      void main(){vec3 box=vec3(34.,18.,34.),vel=vec3(2.2,-19.-seed.x*7.,.9);vec3 p=seed*box+vel*uTime;
        p=mod(p-vec3(uEye.x-17.,0.,uEye.z-17.),box)+vec3(uEye.x-17.,-.5,uEye.z-17.);
        vec3 dir=normalize(vel),side=normalize(cross(dir,uEye-p));float len=.35+seed.y*.5;
        p+=dir*position.y*len+side*position.x*.011;
        float d=length(uEye-p);a=(1.-abs(position.y)*1.7)*smoothstep(.7,3.,d)*(1.-smoothstep(12.,20.,d))*(.35+seed.z*.65);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:`varying float a;uniform float uLight;void main(){gl_FragColor=vec4(vec3(.62,.72,.88)*uLight,max(a,0.)*.72);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});
  const drops=new THREE.Mesh(g,mat);drops.frustumCulled=false;drops.renderOrder=20;scene.add(drops);
  /* little crowns of water where drops strike the ground */
  const M=450,sg=new THREE.InstancedBufferGeometry(),ring=new THREE.RingGeometry(.6,1,10).rotateX(-Math.PI/2);sg.index=ring.index;sg.attributes.position=ring.attributes.position;
  const s2=new Float32Array(M*3);for(let i=0;i<M*3;i++)s2[i]=Math.random();sg.setAttribute('seed',new THREE.InstancedBufferAttribute(s2,3));
  const sm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uTime:U.time,uEye:mat.uniforms.uEye},
    vertexShader:`attribute vec3 seed;uniform float uTime;uniform vec3 uEye;varying float a;
      void main(){float c=uTime*(1.6+seed.z)+seed.z*9.,t=fract(c),k=floor(c);vec2 r=fract(seed.xy+k*vec2(.618,.414));
        vec3 p=vec3(uEye.x-11.+mod(r.x*22.-uEye.x,22.),.06,uEye.z-11.+mod(r.y*22.-uEye.z,22.));
        p+=position*(.02+t*.09);p.y+=sin(t*3.14)*.03;a=(1.-t)*(1.-smoothstep(7.,13.,length(uEye-p)));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:`varying float a;void main(){gl_FragColor=vec4(.6,.72,.9,a*.45);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});
  const splash=new THREE.Mesh(sg,sm);splash.frustumCulled=false;splash.renderOrder=19;scene.add(splash);
  return {drops,splash,set(q){g.instanceCount=q==='high'?N:q==='medium'?3500:1600;sg.instanceCount=q==='low'?120:M},
    update(eye,light,on){drops.visible=splash.visible=on;mat.uniforms.uEye.value.copy(eye);mat.uniforms.uLight.value=light}}
}

/* ---------- screen passes ---------- */
const VERT='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const DEPTH=`uniform sampler2D tDepth;uniform mat4 invProj,invView;
  vec3 viewPos(vec2 uv){float d=texture2D(tDepth,uv).x;vec4 p=invProj*vec4(uv*2.-1.,d*2.-1.,1.);return p.xyz/p.w;}
  float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}`;
const AO=`varying vec2 v;uniform vec2 px;uniform float proj;${DEPTH}
void main(){vec3 p=viewPos(v);if(-p.z>90.){gl_FragColor=vec4(1.);return;}
  vec3 r=viewPos(v+vec2(px.x,0.))-p,l=p-viewPos(v-vec2(px.x,0.)),u=viewPos(v+vec2(0.,px.y))-p,d=p-viewPos(v-vec2(0.,px.y));
  vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(u.z)<abs(d.z)?u:d));
  float rad=.75,sum=0.,a0=ign(gl_FragCoord.xy)*6.283;vec2 ext=vec2(px.x/px.y,1.);
  for(int i=0;i<14;i++){float k=(float(i)+.5)/14.,a=a0+float(i)*2.39996;
    vec2 off=vec2(cos(a),sin(a))*sqrt(k)*rad*proj/-p.z*.5;off.x*=px.x/px.y;
    vec3 s=viewPos(v+off)-p;float len=length(s);
    sum+=max(0.,dot(n,s/(len+1e-4))-.08)*(1.-smoothstep(rad*.6,rad*1.8,len));}
  float ao=clamp(1.-sum/14.*2.5,0.,1.);gl_FragColor=vec4(vec3(ao),1.);}`;
const FOG=`varying vec2 v;uniform float uTime,density,sunOn;uniform vec3 eye,fogColor,sunColor,sunDir;uniform sampler2D tShadow;uniform mat4 shadowMat;
uniform vec3 lpos[3],lcol[3];${DEPTH}
#include <packing>
float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){vec3 vp=viewPos(v);vec3 wp=(invView*vec4(vp,1.)).xyz;vec3 ray=wp-eye;float len=length(ray);ray/=len;
  bool sky=texture2D(tDepth,v).x>.99999;len=min(len,sky?55.:75.);
  float step_=len/float(STEPS),t=step_*ign(gl_FragCoord.xy),trans=1.;vec3 acc=vec3(0.);
  float g=dot(ray,sunDir),phase=.22+pow(max(g,0.),6.)*1.6+pow(max(g,0.),2.)*.25;
  for(int i=0;i<STEPS;i++){vec3 p=eye+ray*t;
    vec3 q=p*vec3(.11,.24,.11)+vec3(uTime*.09,-uTime*.03,uTime*.055);
    float n=n3(q)*.65+n3(q*2.7+uTime*.11)*.35;
    float d=density*exp(-max(p.y,0.)*.3)*smoothstep(.2,.85,n)*2.;
    float lit=1.;
    if(sunOn>.5){vec4 sc=shadowMat*vec4(p,1.);vec3 s=sc.xyz/sc.w;if(s.x>0.&&s.x<1.&&s.y>0.&&s.y<1.&&s.z<1.)lit=step(s.z-.002,unpackRGBAToDepth(texture2D(tShadow,s.xy)));}
    vec3 c=fogColor*.62+sunColor*phase*lit*.55;
    for(int j=0;j<3;j++){vec3 dl=lpos[j]-p;c+=lcol[j]*(.6/(1.+dot(dl,dl)*.55));}
    float a=1.-exp(-d*step_);acc+=c*a*trans;trans*=1.-a;t+=step_;}
  gl_FragColor=vec4(acc,sky?mix(1.,trans,.75):trans);}`;
const COMP=`varying vec2 v;uniform sampler2D tColor,tAO,tFog,tDepth;uniform vec2 px;uniform float useAO,useFog;
void main(){vec3 c=texture2D(tColor,v).rgb;
  if(useAO>.5){float d=texture2D(tDepth,v).x,a=0.,w=0.;for(int y=-1;y<=2;y++)for(int x=-1;x<=2;x++){vec2 u=v+(vec2(x,y)-.5)*px;
      float k=1./(1.+abs(texture2D(tDepth,u).x-d)*3000.);a+=texture2D(tAO,u).r*k;w+=k;}
    a/=w;c*=mix(a,1.,clamp(dot(c,vec3(.2126,.7152,.0722))-.9,0.,.7));}
  if(useFog>.5){vec4 f=vec4(0.);for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,mod(float(i),2.)<.5?-1.:1.)*px*.8;f+=texture2D(tFog,v+o);}f*=.25;c=c*f.a+f.rgb;}
  gl_FragColor=vec4(c,1.);}`;
const GRADE=`varying vec2 v;uniform sampler2D tColor;uniform float uTime,storm,exposure,aspect;uniform vec2 px;
vec3 aces(vec3 c){const mat3 i=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),o=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);
  c=i*(c*exposure/.6);vec3 a=c*(c+.0245786)-.000090537,b=c*(.983729*c+.4329510)+.238081;return clamp(o*(a/b),0.,1.);}
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
vec3 squash(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}
vec3 unsquash(vec3 c){return c/max(1.-max(c.r,max(c.g,c.b)),.04);}
vec3 sq(vec2 p){return squash(texture2D(tColor,p).rgb);}
void main(){vec2 uv=v;
  /* a few drops running down the lens */
  float drop=0.;if(storm>.5){vec2 g=vec2(uv.x*aspect*7.,uv.y*7.),i=floor(g),f=fract(g)-.5;float r=h(i);
    if(r>.93){float t=fract(uTime*.11+h(i+4.));vec2 d=f-vec2((h(i+1.)-.5)*.6,.3-t*.5);d.y*=.8;float m=smoothstep(.13,.04,length(d))*(1.-t);uv-=d*m*.06;drop=m;}}
  vec2 q=v-.5;vec2 ca=q*dot(q,q)*.006*storm;
  vec3 c=vec3(texture2D(tColor,uv+ca).r,texture2D(tColor,uv).g,texture2D(tColor,uv-ca).b);
  /* smooth jagged edges (FXAA), and sharpen only where there is no edge */
  vec3 nw=sq(uv+vec2(-px.x,-px.y)),ne=sq(uv+vec2(px.x,-px.y)),sw=sq(uv+vec2(-px.x,px.y)),se=sq(uv+px),mm=squash(c);
  float lnw=lum(nw),lne=lum(ne),lsw=lum(sw),lse=lum(se),lm=lum(mm);
  float lo=min(lm,min(min(lnw,lne),min(lsw,lse))),hi=max(lm,max(max(lnw,lne),max(lsw,lse)));
  if(hi-lo>max(.025,hi*.1)){
    vec2 d=vec2(-((lnw+lne)-(lsw+lse)),(lnw+lsw)-(lne+lse));
    d=clamp(d/(min(abs(d.x),abs(d.y))+max((lnw+lne+lsw+lse)*.03,.008)),-6.,6.)*px;
    vec3 A=.5*(sq(uv+d*(1./3.-.5))+sq(uv+d*(2./3.-.5))),B=A*.5+.25*(sq(uv-d*.5)+sq(uv+d*.5));
    float lb=lum(B);vec3 f=(lb<lo||lb>hi)?A:B;c=unsquash(f);
  }else{vec3 around=unsquash((nw+ne+sw+se)*.25);c=max(c+(c-around)*.22,0.);}
  c=aces(c)+drop*.05;
  c=mix(c,pow(c,vec3(1./2.2)),1.);
  float l=dot(c,vec3(.2126,.7152,.0722));
  if(storm>.5){c=mix(vec3(l),c,.8);c*=mix(vec3(.84,.98,1.14),vec3(1.08,1.0,.9),smoothstep(.2,.72,l));c=mix(c,c*c*(3.-2.*c),.32);c=c*.975+.012;}
  else{c=mix(vec3(l),c,1.04);c=mix(c,c*c*(3.-2.*c),.22);c*=mix(vec3(.95,.98,1.07),vec3(1.05,1.,.93),smoothstep(.15,.75,l));}
  c*=1.-dot(q,q)*(.34+.34*storm);
  c+=(h(v*913.+fract(uTime*7.))-.5)*(.012+.018*storm);
  gl_FragColor=vec4(c,1.);}`;

/* ---------- the whole look ---------- */
export function createRealism({renderer,scene,cam,sun,hemi,sky,skyU,cfg,textures}){
  initMaps(renderer,cfg.quality==='low'?256:512);
  const rain=Rain(scene),mirror=Mirror();
  const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),post=new THREE.Scene(),ortho=new THREE.OrthographicCamera(-1,1,1,-1,0,1);post.add(quad);
  const pass=(fragmentShader,uniforms,defines)=>new THREE.ShaderMaterial({vertexShader:VERT,fragmentShader,uniforms,defines,depthTest:false,depthWrite:false});
  const size=new THREE.Vector2(),U3=()=>[new V3(),new V3(),new V3()];
  const lights=[0,1,2].map(()=>{const l=new THREE.PointLight(0xff8a30,0,13,1.6);l.position.set(0,-50,0);scene.add(l);return l});
  let q=null,rt=null,rtAO,rtFog,rtComp,bloom,mats,flames=[],scan=0,lightningT=6,flash=0,envStorm,envClear,level=null;

  function env(storm){
    const s=new THREE.Scene(),keep=[skyU.top.value.clone(),skyU.hor.value.clone()];
    skyU.top.value.set(storm?0x2c3a55:0x5a7fb8);skyU.hor.value.set(storm?0x7a8698:0xf0c9a0);
    skyU.storm.value=storm?1:0;
    const dome=new THREE.Mesh(new THREE.SphereGeometry(50,32,20),sky.material);s.add(dome);
    const floor=new THREE.Mesh(new THREE.CircleGeometry(50,24),new THREE.MeshBasicMaterial({color:storm?0x2a241e:0x8a6a44}));floor.rotation.x=-Math.PI/2;floor.position.y=-3;s.add(floor);
    for(const [x,y,z,w,h,k] of storm?[[-20,22,10,22,8,1.6],[24,14,-14,14,5,.9]]:[[18,28,14,16,16,3]]){
      const panel=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new C(storm?0x9fb4d8:0xffe2b0).multiplyScalar(k),side:THREE.DoubleSide}));panel.position.set(x,y,z);panel.lookAt(0,0,0);s.add(panel)}
    const pm=new THREE.PMREMGenerator(renderer),t=pm.fromScene(s,.03).texture;pm.dispose();
    skyU.top.value.copy(keep[0]);skyU.hor.value.copy(keep[1]);return t}

  function setup(quality){
    level=quality;
    rain.set(quality);
    if(rt){[rt,rtAO,rtFog,rtComp].forEach(t=>t.dispose());bloom.dispose();rt=null}
    scene.traverse(o=>{const m=o.material;if(m&&m.userData&&m.userData.surf){m.defines={...(m.defines||{})};if(quality==='high')m.defines.TRIPLANAR='';else delete m.defines.TRIPLANAR;m.needsUpdate=true}});
    if(quality==='low')return;
    const depth=new THREE.DepthTexture();depth.type=THREE.UnsignedIntType;
    rt=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,depthTexture:depth,samples:quality==='high'?4:0});
    const half={type:THREE.HalfFloatType,depthBuffer:false};
    rtAO=new THREE.WebGLRenderTarget(2,2,half);rtFog=new THREE.WebGLRenderTarget(2,2,half);rtComp=new THREE.WebGLRenderTarget(4,4,half);
    bloom=new UnrealBloomPass(new THREE.Vector2(256,256),.55,.6,.96);
    const d=()=>({tDepth:{value:depth},invProj:{value:new THREE.Matrix4()},invView:{value:new THREE.Matrix4()}});
    mats={ao:pass(AO,{...d(),px:{value:new THREE.Vector2()},proj:{value:1}}),
      fog:pass(FOG,{...d(),uTime:U.time,density:{value:.02},sunOn:{value:0},eye:{value:new V3()},fogColor:{value:new C()},sunColor:{value:new C()},sunDir:{value:new V3(0,1,0)},
        tShadow:{value:blank},shadowMat:{value:new THREE.Matrix4()},lpos:{value:U3()},lcol:{value:U3()}},{STEPS:quality==='high'?22:12}),
      comp:pass(COMP,{tColor:{value:rt.texture},tAO:{value:rtAO.texture},tFog:{value:rtFog.texture},tDepth:{value:depth},px:{value:new THREE.Vector2()},useAO:{value:1},useFog:{value:1}}),
      grade:pass(GRADE,{tColor:{value:rtComp.texture},uTime:U.time,storm:{value:0},exposure:{value:1},aspect:{value:1},px:{value:new THREE.Vector2()}})};
    size.set(0,0);
  }
  function fit(){
    const v=new THREE.Vector2();renderer.getDrawingBufferSize(v);if(v.equals(size)||!rt)return;size.copy(v);
    const w=v.x,h=v.y,hw=Math.max(2,w>>1),hh=Math.max(2,h>>1);
    rt.setSize(w,h);rtComp.setSize(w,h);rtAO.setSize(hw,hh);rtFog.setSize(hw,hh);bloom.setSize(w>>1,h>>1);mirror.size(w*.5,h*.5);
    mats.ao.uniforms.px.value.set(1/hw,1/hh);mats.comp.uniforms.px.value.set(1/hw,1/hh);mats.grade.uniforms.px.value.set(1/w,1/h);mats.grade.uniforms.aspect.value=w/h;
  }
  const draw=(m,target)=>{quad.material=m;renderer.setRenderTarget(target);renderer.render(post,ortho)};

  function findFlames(){flames=[];const v=new V3();
    scene.traverseVisible(o=>{if(o.isSprite&&o.material.blending===THREE.AdditiveBlending&&o.material.map){o.getWorldPosition(v);
      if(!flames.some(p=>p.distanceToSquared(v)<1.4))flames.push(v.clone())}})}

  const save={sun:new C(),top:new C(),hor:new C(),fog:new C(),hemi:new C(),ground:new C()};
  return {
    get quality(){return level},
    adopt(){adopt(scene,textures());if(level==='high')scene.traverse(o=>{const m=o.material;if(m?.userData?.surf&&m.userData.surf!=='water'&&!m.defines?.TRIPLANAR){m.defines={...(m.defines||{}),TRIPLANAR:''};m.needsUpdate=true}})},
    render(dt,look){
      const quality=cfg.battery&&cfg.quality==='high'?'medium':cfg.quality,storm=cfg.weather!=='clear';
      if(quality!==level)setup(quality);
      U.time.value=(U.time.value+dt)%3600;U.wet.value=storm?1:0;
      if((scan-=dt)<=0){scan=.7;this.adopt();findFlames()}
      /* nearest fires become real lights */
      flames.sort((a,b)=>a.distanceToSquared(look)-b.distanceToSquared(look));
      lights.forEach((l,i)=>{const p=flames[i];if(p){l.position.copy(p).y+=.35;l.intensity=(storm?12:6)*(1+Math.sin(U.time.value*13+i*7)*.12+Math.sin(U.time.value*29+i)*.08)}else l.intensity=0});

      /* storm light is laid over whatever the chapter set, then taken off again */
      save.sun.copy(sun.color);save.top.copy(skyU.top.value);save.hor.copy(skyU.hor.value);save.fog.copy(scene.fog.color);save.hemi.copy(hemi.color);save.ground.copy(hemi.groundColor);
      skyU.storm.value=storm?1:0;
      const si=sun.intensity,hi=hemi.intensity,near=scene.fog.near,far=scene.fog.far;
      envClear||=env(false);envStorm||=env(true);scene.environment=storm?envStorm:envClear;
      if(storm){
        if((lightningT-=dt)<=0){lightningT=7+Math.random()*14;flash=1}
        flash=Math.max(0,flash-dt*3.2);const zap=flash*(Math.sin(flash*31)>-.2?1:.2);
        const mood=(c,hex,k)=>c.lerp(tmp.set(hex),k);
        mood(sun.color,0xa9c2ee,.78);sun.intensity=si*1.05+zap*3.5;
        mood(skyU.top.value,0x141c2e,.86);mood(skyU.hor.value,0x58667a,.84);skyU.top.value.addScalar(zap*.25);skyU.hor.value.addScalar(zap*.3);
        mood(scene.fog.color,0x3f4d60,.85);scene.fog.near=16;scene.fog.far=190;
        mood(hemi.color,0x8aa4cc,.75);mood(hemi.groundColor,0x3a2f28,.7);hemi.intensity=hi*.62+zap;
      }else{sun.intensity=si*1.25;hemi.intensity=hi*.6}
      U.rimColor.value.set(storm?0x8fb0ff:0xffc890);
      const eye=cam.getWorldPosition(tmpV);
      rain.update(eye,storm?.75+flash*2:0,storm);
      cam.updateMatrixWorld();

      if(quality==='low'){renderer.setRenderTarget(null);renderer.toneMappingExposure=storm?1.2:1;U.reflOn.value=0;renderer.render(scene,cam)}
      else{
        fit();
        if(quality==='high'&&(storm||waterMeshes.length))mirror.render(renderer,scene,cam,.05);else U.reflOn.value=0;
        renderer.setRenderTarget(rt);renderer.render(scene,cam);
        const A=mats.ao.uniforms;A.invProj.value.copy(cam.projectionMatrixInverse);A.proj.value=cam.projectionMatrix.elements[5];draw(mats.ao,rtAO);
        const F=mats.fog.uniforms;F.invProj.value.copy(cam.projectionMatrixInverse);F.invView.value.copy(cam.matrixWorld);F.eye.value.copy(eye);
        F.fogColor.value.copy(scene.fog.color);F.sunColor.value.copy(sun.color).multiplyScalar(sun.intensity*(storm?.22:.12));
        F.sunDir.value.copy(sun.position).sub(sun.target.position).normalize();F.density.value=storm?.022:.006;
        const sh=sun.shadow;F.sunOn.value=renderer.shadowMap.enabled&&sh.map?1:0;if(F.sunOn.value){F.tShadow.value=sh.map.texture;F.shadowMat.value.copy(sh.matrix)}
        lights.forEach((l,i)=>{F.lpos.value[i].copy(l.position);F.lcol.value[i].set(l.color.r,l.color.g,l.color.b).multiplyScalar(l.intensity*.02)});
        draw(mats.fog,rtFog);
        draw(mats.comp,rtComp);
        bloom.strength=storm?.45:.32;bloom.render(renderer,null,rtComp,0,false);
        const G=mats.grade.uniforms;G.storm.value=storm?1:0;G.exposure.value=storm?1.34:.98;draw(mats.grade,null);
      }
      sun.color.copy(save.sun);skyU.top.value.copy(save.top);skyU.hor.value.copy(save.hor);scene.fog.color.copy(save.fog);hemi.color.copy(save.hemi);hemi.groundColor.copy(save.ground);
      sun.intensity=si;hemi.intensity=hi;scene.fog.near=near;scene.fog.far=far;
    }
  };
}
const tmp=new C(),tmpV=new V3();

/* ---------- soft shadows: a rotated disc of samples, wider than the stock filter ---------- */
export function softShadows(){
  THREE.ShaderChunk.shadowmap_pars_fragment=THREE.ShaderChunk.shadowmap_pars_fragment.replace('#if defined( SHADOWMAP_TYPE_PCF )\n',`#if defined( SHADOWMAP_TYPE_PCF )
      {float rot=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.28318,sum=0.;
      for(int i=0;i<14;i++){float r=sqrt((float(i)+.5)/14.),a=rot+float(i)*2.39996;
        sum+=texture2DCompare(shadowMap,shadowCoord.xy+vec2(cos(a),sin(a))*r*shadowRadius/shadowMapSize,shadowCoord.z);}
      return sum/14.;}
    #elif 0
`);
}
