// Original procedural athlete meshes; no remote assets or motion capture.
// Three.js is bundled locally by CI. Rust remains the sole simulation clock.
import * as T from "./vendor/three.module.js";
import {pose} from "./boxer.mjs";
const V=(p)=>new T.Vector3(...p);
const Y=new T.Vector3(0,1,0), Z=new T.Vector3(0,0,1);
const mat=(color,roughness=.72,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
const sphere=new T.SphereGeometry(1,40,28);
const cylinder=new T.CylinderGeometry(1,1,1,32,1);
function mesh(parent,geo,material){const m=new T.Mesh(geo,material);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
function ell(parent,material,x,y,z,sx,sy,sz){const m=mesh(parent,sphere,material);m.position.set(x,y,z);m.scale.set(sx,sy,sz);return m;}
function box(parent,material,x,y,z,sx,sy,sz){const m=mesh(parent,new T.BoxGeometry(sx,sy,sz),material);m.position.set(x,y,z);return m;}
function group(parent){const g=new T.Group();parent.add(g);return g;}
function segment(parent,material,r1,r2){
 const g=group(parent),body=mesh(g,new T.CylinderGeometry(r2,r1,1,32,1),material);
 ell(g,material,0,-.5,0,r1,r1*.9,r1);ell(g,material,0,.5,0,r2,r2*.85,r2);
 return {g,body,set(a,b){const d=V(b).sub(V(a));g.position.copy(V(a).addScaledVector(d,.5));g.quaternion.setFromUnitVectors(Y,d.clone().normalize());g.scale.set(1,d.length(),1);}};
}
function lathe(parent,material,points){return mesh(parent,new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),48),material);}
function athlete(scene,kit,ghost=false){
 const root=group(scene),skin=mat(kit.skin,.63),darkSkin=mat(kit.darkSkin,.76),fabric=mat(kit.shirt,.92),shorts=mat(kit.shorts,.86),trim=mat(kit.trim,.7),leather=new T.MeshPhysicalMaterial({color:kit.glove,roughness:.39,metalness:0,clearcoat:.28,clearcoatRoughness:.48}),seam=mat(kit.seam,.66),hair=mat(kit.hair,.95),white=mat(0xe6e4df,.58),black=mat(0x19181c,.68),sole=mat(0x111820,.91);
 if(ghost)for(const m of [skin,darkSkin,fabric,shorts,trim,leather,seam,hair,white,black,sole]){m.color.setHex(0x42d6ef);m.transparent=true;m.opacity=.24;m.depthWrite=false;}
 const hips=group(root),torso=group(root),head=group(root);
 const pelvis=lathe(hips,shorts,[[.09,-.16],[.15,-.12],[.18,-.04],[.17,.07],[.14,.1]]);pelvis.scale.z=.76;
 const waistband=lathe(hips,trim,[[.171,.047],[.174,.09],[.169,.115]]);waistband.scale.z=.78;
 // Tapered athletic torso and separate chest/shoulder contours.
 const trunk=lathe(torso,fabric,[[.115,-.33],[.132,-.28],[.135,-.16],[.165,-.02],[.205,.07],[.185,.14],[.09,.18]]);
 trunk.scale.z=.68;
 for(const s of [-1,1]){
  ell(torso,fabric,s*.087,.055,.065,.108,.105,.085);
  ell(torso,fabric,s*.17,.065,0,.081,.105,.081);
  const stripe=ell(torso,trim,s*.143,-.14,0,.012,.15,.021);stripe.rotation.z=-s*.12;
 }
 ell(torso,skin,0,.17,.018,.067,.105,.067);
 // Sculpted facial volumes, nose, eyebrows, eyes, ears, jaw and cropped hair.
 ell(head,skin,0,0,0,.092,.121,.086);
 ell(head,skin,0,-.061,.014,.073,.067,.068);
 ell(head,hair,0,.066,-.014,.094,.062,.088);
 for(const s of [-1,1]){
  ell(head,skin,s*.091,-.006,0,.019,.035,.018);
  ell(head,darkSkin,s*.091,-.005,.012,.009,.02,.008);
  ell(head,white,s*.033,.017,.073,.022,.010,.012);
  ell(head,black,s*.032,.017,.084,.009,.009,.004);
  const brow=ell(head,hair,s*.034,.035,.074,.025,.005,.007);brow.rotation.z=s*.1;
  ell(head,skin,s*.047,-.018,.058,.033,.038,.031);
 }
 ell(head,skin,0,-.011,.086,.016,.037,.026);
 ell(head,darkSkin,0,-.051,.074,.033,.006,.012);
 ell(head,skin,0,-.065,.065,.041,.012,.02);
 const arms=[],legs=[],gloves=[];
 for(let i=0;i<2;i++){
  const upper=segment(root,skin,.064,.047),fore=segment(root,skin,.047,.034);
  const shoulder=ell(root,skin,0,0,0,.075,.081,.074),elbow=ell(root,skin,0,0,0,.048,.048,.048);
  const glove=group(root);
  // Local Z points toward knuckles, wrist is origin. Thumb is on inner side.
  // Continuous sculpted padding: elliptical cross sections along wrist-to-knuckle Z.
  const profile=[[0,.045,.038],[.025,.054,.046],[.055,.070,.058],[.092,.078,.066],[.13,.075,.064],[.162,.060,.050],[.183,.031,.029],[.19,.001,.001]];
  const vertices=[],indices=[],rings=64,sections=64;
  for(let j=0;j<=sections;j++){
   const z=.19*j/sections;
   let k=0;while(k<profile.length-2&&z>profile[k+1][0])k++;
   const a=profile[k],b=profile[k+1],u=(z-a[0])/(b[0]-a[0]),w=u*u*(3-2*u);
   const rx=T.MathUtils.lerp(a[1],b[1],w),ry=T.MathUtils.lerp(a[2],b[2],w);
   for(let n=0;n<=rings;n++){const q=n/rings*Math.PI*2;vertices.push(rx*Math.cos(q),ry*Math.sin(q)+.008*Math.sin(Math.PI*z/.19),z);}
  }
  for(let j=0;j<sections;j++)for(let n=0;n<rings;n++){const a=j*(rings+1)+n,b=a+rings+1;indices.push(a,a+1,b,b,a+1,b+1);}
  const shell=new T.BufferGeometry();shell.setAttribute("position",new T.Float32BufferAttribute(vertices,3));shell.setIndex(indices);shell.computeVertexNormals();mesh(glove,shell,leather);
  const cuff=lathe(glove,leather,[[.041,-.074],[.052,-.074],[.055,-.060],[.054,-.012],[.047,.018],[.041,.018]]);cuff.rotation.x=Math.PI/2;
  const strap=lathe(glove,seam,[[.056,-.058],[.057,-.048],[.057,-.019],[.055,-.010]]);strap.rotation.x=Math.PI/2;
  const thumb=ell(glove,leather,0,-.034,.061,.035,.034,.069);
  const palm=ell(glove,seam,0,-.045,.067,.044,.016,.058);
  box(glove,white,0,.057,-.035,.052,.003,.026);
  // Curved piping follows the actual padded shell; stitches are subtle leather details.
  for(const sign of [-1,1]){
   const points=profile.slice(1,-1).map(([z,rx,ry])=>new T.Vector3(sign*rx*.86,-ry*.49+.008*Math.sin(Math.PI*z/.19),z));
   mesh(glove,new T.TubeGeometry(new T.CatmullRomCurve3(points),40,.0018,6,false),seam);
   for(let j=0;j<12;j++){const z=.026+j*.010;let k=0;while(k<profile.length-2&&z>profile[k+1][0])k++;const a=profile[k],b=profile[k+1],u=(z-a[0])/(b[0]-a[0]),w=u*u*(3-2*u);const rx=T.MathUtils.lerp(a[1],b[1],w),ry=T.MathUtils.lerp(a[2],b[2],w);const stitch=ell(glove,seam,sign*rx*.89,-ry*.46+.008*Math.sin(Math.PI*z/.19),z,.0018,.0018,.003);}
  }
  arms.push({upper,fore,shoulder,elbow,glove,thumb});gloves.push(glove);
  const thigh=segment(root,skin,.086,.061),shin=segment(root,skin,.061,.038),shortLeg=segment(root,shorts,.091,.083);
  const knee=ell(root,skin,0,0,0,.062,.065,.06),boot=group(root);
  ell(boot,sole,0,-.052,.067,.061,.022,.136);
  ell(boot,trim,0,-.028,.067,.057,.024,.13);
  ell(boot,sole,0,.009,.058,.056,.055,.12);
  ell(boot,sole,0,.066,-.005,.047,.087,.055);
  for(let j=0;j<5;j++)box(boot,white,0,.047+j*.013,.091-j*.012,.057,.006,.007);
  legs.push({thigh,shin,shortLeg,knee,boot});
 }
 function apply(r,move,stance,tick){
  hips.position.copy(V(r.hip));hips.rotation.y=r.hips*r.lead;
  torso.position.copy(V(r.chest));torso.rotation.y=r.turn*r.lead;
  torso.rotation.z=-Math.atan2(r.chest[0]-r.hip[0],r.chest[1]-r.hip[1]);
  head.position.copy(V(r.head));head.rotation.y=r.turn*r.lead*.32;head.rotation.x=.10;
  for(let i=0;i<2;i++){
   const a=arms[i],p=r.arms[i];a.upper.set(p[0],p[1]);a.fore.set(p[1],p[2]);
   a.shoulder.position.copy(V(p[0]));a.elbow.position.copy(V(p[1]));a.glove.position.copy(V(p[2]));
   const axis=V(p[2]).sub(V(p[1])).normalize();
   // Orthonormal frame: wrist extension is fixed to forearm, hand roll is mirrored.
   const side=(i===0?-1:1)*r.lead;
   // Project a mirrored medial reference onto the wrist plane. Unlike a world-up
   // switch this stays continuous through upright guard and uppercuts.
   const medial=new T.Vector3(-side,0,0);
   const id=move?.move??-1,pr=T.MathUtils.clamp(move?.progress??0,0,1),active=id>=0&&id<6&&id%2===i;
   const drive=Math.sin(Math.PI*pr);
   const desired=medial.clone().multiplyScalar(1-(active&&id<2?.88*drive:active&&id<4?.35*drive:0));
   desired.y+=active&&id<2?-.9*drive:active&&id<4?-.35*drive:active&&id<6?.30*drive:0;
   desired.addScaledVector(axis,-desired.dot(axis));
   if(desired.lengthSq()<1e-8){desired.set(0,0,1);desired.addScaledVector(axis,-desired.dot(axis));}
   if(desired.lengthSq()<1e-8)desired.set(0,1,0).addScaledVector(axis,-axis.y);
   const right=desired.normalize().multiplyScalar(-side),up=new T.Vector3().crossVectors(axis,right).normalize();
   a.glove.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(right,up,axis));
   a.thumb.position.x=-side*.057;a.thumb.rotation.y=-side*.22;
   const l=legs[i],q=r.legs[i];l.thigh.set(q[0],q[1]);l.shin.set(q[1],q[2]);
   const end=V(q[0]).lerp(V(q[1]),.64).toArray();l.shortLeg.set(q[0],end);
   l.knee.position.copy(V(q[1]));l.boot.position.copy(V(q[2]));l.boot.rotation.y=side*.13+(id===10&&i===1?.60*drive*r.lead:0);
   l.boot.rotation.x=id===1&&i===1?-.22*drive:0;
  }
 }
 return {root,apply,gloves,foreground:arms.flatMap(a=>[a.fore.g,a.glove])};
}
const PLAYER={skin:0xb98461,darkSkin:0x85543d,shirt:0x152b43,shorts:0x142333,trim:0xe8e3d6,glove:0x85bd37,seam:0x385724,hair:0x252222};
const PARTNER={skin:0x926047,darkSkin:0x67412f,shirt:0x651b2a,shorts:0x25202d,trim:0xd9d5cb,glove:0xc62639,seam:0x651924,hair:0x1a1716};
export function createStudio(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:"high-performance"});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.75));renderer.setSize(960,540,false);
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
 const scene=new T.Scene();scene.background=new T.Color(0x101824);scene.fog=new T.FogExp2(0x101824,.065);
 const camera=new T.PerspectiveCamera(40,16/9,.035,65);
 scene.add(new T.HemisphereLight(0xe5f1ff,0x27303e,2.0));
 const key=new T.DirectionalLight(0xffe8d2,3.1);key.position.set(-3,6,-3);key.castShadow=true;key.shadow.mapSize.set(1024,1024);
 Object.assign(key.shadow.camera,{left:-3.5,right:3.5,top:3.5,bottom:-3.5,near:.1,far:15});key.shadow.bias=-.0005;key.shadow.normalBias=.025;scene.add(key);
 const rim=new T.DirectionalLight(0x9ecbff,2.0);rim.position.set(4,3,4);scene.add(rim);
 const fill=new T.DirectionalLight(0xffdddd,.65);fill.position.set(3,2,-4);scene.add(fill);
 const floor=mat(0x33485e,.94),edge=mat(0x182230),steel=mat(0x607084,.35,.45),ropeWhite=mat(0xd1d6df),ropeRed=mat(0xa8293c);
 box(scene,edge,0,-.19,0,5.1,.35,5.1);box(scene,floor,0,-.009,0,4.9,.018,4.9);
 const floorPlane=mesh(scene,new T.PlaneGeometry(55,55),mat(0x18212d));floorPlane.rotation.x=-Math.PI/2;floorPlane.position.y=-.38;
 for(const x of [-2.4,2.4])for(const z of [-2.4,2.4]){
  const post=mesh(scene,cylinder,steel);post.scale.set(.067,1.6,.067);post.position.set(x,.8,z);
  box(scene,x*z>0?ropeRed:ropeWhite,x,1.1,z,.16,.6,.16);
 }
 for(const y of [.47,.82,1.17])for(const axis of [0,1])for(const sign of [-1,1]){
  const rope=mesh(scene,new T.CylinderGeometry(.014,.014,4.8,16),y===.82?ropeRed:ropeWhite);
  rope.position.set(axis===0?0:sign*2.4,y,axis===0?sign*2.4:0);rope.rotation.z=axis===0?Math.PI/2:0;rope.rotation.x=axis===1?Math.PI/2:0;
 }
 for(let i=-3;i<=3;i++){box(scene,steel,i*1.8,3.5,-5.5,.7,.05,.22);}
 // Gym walls and overhead fixture silhouettes.
 box(scene,mat(0x1b2735),0,2,-6,14,4,.2);
 const player=athlete(scene,PLAYER),partner=athlete(scene,PARTNER),ghost=athlete(scene,PLAYER,true);
 const guide=group(scene);
 for(const x of [-.19,.19]){
  const m=mesh(guide,new T.RingGeometry(.063,.079,48),new T.MeshBasicMaterial({color:0xb7eb68,side:T.DoubleSide,transparent:true,opacity:.75}));
  m.rotation.x=-Math.PI/2;m.position.set(x,.008,x<0?.245:-.24);
 }
 function draw(f,o){
  const {camera:cam=3,tick=0,reduced=false,solo=false}=o;
  const gap=Math.max(1.1,Math.min(2.5,f.distance||1.8)),px=(f.lateral||0)*.65,pz=solo?0:-gap/2;
  player.root.position.set(px,0,pz);partner.root.position.set(0,0,gap/2);partner.root.rotation.y=Math.PI;
  const rig=pose(f.player,f.stance,tick,reduced),other=pose(f.partner,1,tick+15,reduced);
  player.apply(rig,f.player,f.stance,tick);partner.apply(other,f.partner,1,tick);
  player.root.visible=true;partner.root.visible=!solo;
  ghost.root.visible=!!o.ghost&&cam!==0;
  if(o.ghost){const g=o.ghost;ghost.root.position.set((g.lateral||0)*.65,0,-Math.max(1.1,Math.min(2.5,g.distance||gap))/2);ghost.apply(pose(g.player,g.stance,tick,true),g.player,g.stance,tick);}
  guide.visible=!!o.guides&&cam!==0;guide.position.set(px,0,pz);guide.scale.x=f.stance;
  // First person: hide head/torso/legs, show actual forearms and gloves.
  for(const child of player.root.children)child.visible=true;
  if(cam===0){
   const visible=new Set(player.foreground);
   // The arm chains/shoulder joints remain visible as naturally foreshortened foreground.
   for(const child of player.root.children)child.visible=visible.has(child);
   const eye=rig.head,dx=reduced?0:eye[0],dy=reduced?1.57:eye[1];
   camera.position.set(px+dx,dy+.04,pz+.045);camera.fov=72;
   camera.lookAt(px+dx*.35,1.37,solo?pz+1.9:gap/2);
  }else{
   camera.fov=39;
   const c=cam===1?[-4.7,2.3,.1]:cam===2?[4.7,2.3,-.1]:[3.2,2.15,-3.9];
   camera.position.set(...c);camera.lookAt(0,.86,solo?0:-.04);
  }
  camera.updateProjectionMatrix();renderer.render(scene,camera);
 }
 function dispose(){scene.traverse(x=>{if(x.isMesh){if(x.geometry!==sphere&&x.geometry!==cylinder)x.geometry.dispose();if(x.material?.dispose)x.material.dispose();}});renderer.dispose();}
 return {draw,dispose};
}
