// Anatomically proportioned procedural 3D skeleton, projected onto Canvas.
// All animation is a pure function of the original simulation frame.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const mix=(a,b,t)=>a+(b-a)*t;
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const mul=(a,s)=>a.map(v=>v*s);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const unit=a=>mul(a,1/(Math.hypot(...a)||1));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
const pulse=(t,peak=.4)=>t<peak?smooth(t/peak):1-smooth((t-peak)/(1-peak));
const rotate=(p,a)=>[p[0]*Math.cos(a)+p[2]*Math.sin(a),p[1],-p[0]*Math.sin(a)+p[2]*Math.cos(a)];
// Solve a two-link chain using a pole vector; lengths remain fixed even at full reach.
export function chain(root,target,pole,l1,l2){
 const v=sub(target,root),d=clamp(Math.hypot(...v),Math.abs(l1-l2)+.001,l1+l2-.001);
 const axis=unit(Math.hypot(...v)>.00001?v:[0,0,1]);
 let bend=sub(pole,mul(axis,dot(pole,axis)));if(Math.hypot(...bend)<.001)bend=cross(axis,Math.abs(axis[1])>.9?[1,0,0]:[0,1,0]);
 const a=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-a*a));
 return [root,add(root,add(mul(axis,a),mul(unit(bend),h))),add(root,mul(axis,d))];
}
// Coordinates: metres, Y up, Z toward the opponent, X across the body.
export function pose(m,stance=1,tick=0,reduced=false){
 const id=m?.move??-1,t=clamp(m?.progress??0,0,1),p=pulse(t),lead=stance<0?-1:1;
 const punch=id>=0&&id<=5,hand=id%2===0?0:1;
 let turn=.23,hips=.19,shift=0,forward=0,drop=0,lean=0;
 const breathe=reduced?0:Math.sin(tick/60*3.5)*.009;
 if(punch){turn+=(hand===0?-.32:.85)*p;hips+=(hand===0?-.14:.55)*p;forward+=(hand===0?.075:.12)*p;lean=.055*p;if(id>=4)drop=.055*pulse(t,.18);}
 if(id===12||id===13){shift=(id===12?-1:1)*.17*p;drop=.065*p;turn+=(id===12?-.26:.26)*p;}
 if(id===14)drop=.24*p;
 if(id===15){drop=.23*p;shift=.19*Math.sin(2*Math.PI*t)*p;turn+=.25*Math.sin(2*Math.PI*t);}
 if(id===10){turn+=.62*p;hips+=.62*p;}
 if(id>=6&&id<=9){const sign=id===6||id===9?1:-1;if(id<=7)forward=.07*sign*p;else shift=.07*sign*p;}
 const hip=[shift, .92-drop+breathe,forward], chest=add(hip,[shift*.17,.38,lean+.025]), head=add(chest,[shift*.13,.27,.035]);
 const arms=[],legs=[];
 for(let i=0;i<2;i++){
  const side=(i===0?-1:1)*lead;
  const shoulder=add(chest,rotate([side*.205,.035,0],turn*lead));
  let glove=[side*.145,head[1]-.09,head[2]+.23+(i===0?.09:0)];
  let pole=[side*.55,-1,-.1];
  if(punch&&i===hand){
   if(id<2){glove=add(shoulder,[side*.025,.04,.63]);glove=add(mul([side*.145,head[1]-.09,head[2]+.23+(i===0?.09:0)],1-p),mul(glove,p));}
   else if(id<4){const arc=mix(side*.85,-side*.65,smooth(t/.48));const target=add(shoulder,[Math.sin(arc)*.48,.035,Math.cos(arc)*.44]);glove=add(mul(glove,1-p),mul(target,p));pole=[side*.9,.10,.25];}
   else {const load=pulse(t,.17)*(1-smooth(t/.38));glove=add(glove,[-side*.035*p,-.30*load+.13*p,.24*p]);pole=[side*.45,-1,.25];}
  }
  if(id===11)glove=add(glove,[-side*.035*p,.12*p,-.065*p]);
  arms.push(chain(shoulder,glove,pole,.32,.32));
  const hipJoint=add(hip,rotate([side*.105,-.04,0],hips*lead));
  let foot=[side*.19,.085,i===0?.245:-.24];
  if(id>=6&&id<=9){const sign=id===6||id===9?1:-1;const first=(id===6||id===8)?0:1;const phase=i===first?smooth(t*2):smooth(t*2-1);const stride=.22*pulse(phase,.55);foot[id<=7?2:0]+=sign*stride;foot[1]+=.055*Math.sin(Math.PI*phase);}
  if(id===10&&i===1)foot=rotate(foot,.6*lead*p);
  if(punch&&hand===1&&i===1)foot[1]+=.035*p;
  legs.push(chain(hipJoint,foot,[side*.18,0,1],.46,.46));
 }
 return {hip,chest,head,arms,legs,turn,hips,lead};
}
function tint(hex,k){const n=parseInt(hex.slice(1),16);return '#'+[n>>16,(n>>8)&255,n&255].map(v=>clamp(Math.round(v*k),0,255).toString(16).padStart(2,'0')).join('');}
function ellipse(ctx,x,y,rx,ry,color){ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,Math.PI*2);ctx.fill();}
function line(ctx,a,b,color,width=1){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();}
function polygon(ctx,pts,color){ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(...pts[0].slice(0,2));for(const p of pts.slice(1))ctx.lineTo(...p.slice(0,2));ctx.closePath();ctx.fill();}
function capsule(ctx,a,b,ra,rb,color){
 const angle=Math.atan2(b[1]-a[1],b[0]-a[0]),nx=-Math.sin(angle),ny=Math.cos(angle);
 const g=ctx.createLinearGradient(a[0]+nx*ra,a[1]+ny*ra,a[0]-nx*ra,a[1]-ny*ra);
 g.addColorStop(0,tint(color,.58));g.addColorStop(.38,tint(color,1.13));g.addColorStop(.7,color);g.addColorStop(1,tint(color,.67));
 polygon(ctx,[[a[0]+nx*ra,a[1]+ny*ra],[b[0]+nx*rb,b[1]+ny*rb],[b[0]-nx*rb,b[1]-ny*rb],[a[0]-nx*ra,a[1]-ny*ra]],g);
 ellipse(ctx,a[0],a[1],ra,ra,color);ellipse(ctx,b[0],b[1],rb,rb,tint(color,.9));
}
// Wrist is the attachment point. The local positive Y axis points back to
// the elbow; knuckles extend in the opposite direction. No floating cuffs.
export function gloveBasis(elbow,wrist,handedness=1){
 const dx=wrist[0]-elbow[0],dy=wrist[1]-elbow[1],len=Math.hypot(dx,dy);
 const forward=len>1e-6?[dx/len,dy/len]:[0,-1];
 return {angle:Math.atan2(forward[1],forward[0])+Math.PI/2,forward,thumb:handedness<0?-1:1};
}
function glove(ctx,elbow,wrist,s,color,handedness=1){
 const {angle,thumb}=gloveBasis(elbow,wrist,handedness);
 ctx.save();ctx.translate(wrist[0],wrist[1]);ctx.rotate(angle);
 // Cuff straddles wrist, padded fist extends beyond it, not over the forearm.
 const g=ctx.createRadialGradient(-s*.22,-s*.92,s*.07,0,-s*.72,s*1.25);
 g.addColorStop(0,tint(color,1.48));g.addColorStop(.55,color);g.addColorStop(1,tint(color,.48));
 ctx.fillStyle=tint(color,.58);ctx.beginPath();ctx.roundRect(-s*.57,-s*.13,s*1.14,s*.56,s*.12);ctx.fill();
 ctx.fillStyle="#e5e8e9";ctx.fillRect(-s*.30,s*.13,s*.60,s*.12);
 ellipse(ctx,0,-s*.73,s*.77,s*.87,g);
 ellipse(ctx,thumb*s*.59,-s*.36,s*.31,s*.49,tint(color,.83));
 ctx.strokeStyle=tint(color,.58);ctx.lineWidth=Math.max(1,s*.035);ctx.beginPath();ctx.arc(0,-s*.72,s*.55,.25,2.7);ctx.stroke();
 ctx.restore();
}
function cameraProject(camera){
 const eye=camera===0?[0,1.56,-2.30]:camera===1?[-5.7,2.7,-.4]:camera===2?[5.7,2.7,.4]:[4.1,2.65,-5.0];
 const target=camera===0?[0,1.38,.9]:[0,.95,0],f=unit(sub(target,eye)),r=unit(cross([0,1,0],f)),u=cross(f,r),lens=camera===0?650:1250;
 return p=>{const d=sub(p,eye),z=Math.max(.15,dot(d,f)),s=lens/z;return [480+dot(d,r)*s,270-dot(d,u)*s,z,s];};
}
function boxer(ctx,project,root,angle,m,stance,tick,kit,ghost=false,reduced=false){
 const rig=pose(m,stance,tick,reduced),world=p=>add(root,rotate(p,angle)),P=p=>project(world(p));
 const skin=ghost?"#61d9e8":kit.skin,shorts=ghost?"#329cae":kit.shorts,shirt=ghost?"#438c99":kit.shirt,gloves=ghost?"#6ce4ee":kit.gloves;
 const parts=[];
 const enqueue=(p,fn)=>parts.push([P(p)[2],fn]);
 const limb=(a,b,ra,rb,color)=>{const A=P(a),B=P(b);enqueue(mul(add(a,b),.5),()=>capsule(ctx,A,B,ra*A[3],rb*B[3],color));};
 for(const leg of rig.legs){
  limb(leg[0],leg[1],.086,.065,shorts);limb(leg[1],leg[2],.064,.042,skin);
  const a=P(leg[2]),b=P(add(leg[2],[0,-.025,.13]));enqueue(leg[2],()=>{capsule(ctx,a,b,.064*a[3],.058*b[3],"#202a37");line(ctx,[a[0],a[1]+a[3]*.035],[b[0],b[1]+b[3]*.035],"#e8edf1",3);});
 }
 const torso=(center,rx,ry,rz,turn,color)=>{const points=[];for(let j=0;j<24;j++){const a=j*Math.PI/12;points.push(P(add(center,rotate([Math.cos(a)*rx,Math.sin(a)*ry,rz*Math.cos(a)],turn))));}const c=P(center);const g=ctx.createRadialGradient(c[0]-rx*c[3]*.35,c[1]-ry*c[3]*.4,1,c[0],c[1],Math.max(rx,ry)*c[3]*1.25);g.addColorStop(0,tint(color,1.25));g.addColorStop(1,tint(color,.62));polygon(ctx,points,g);};
 // Torso front and back surfaces use orientation-dependent width.
 const h=P(rig.hip),ch=P(rig.chest),hd=P(rig.head);
 const viewWidth=Math.max(.48,Math.abs(Math.cos(angle+rig.turn)));
 enqueue(rig.hip,()=>{torso(rig.hip,.16,.15,.08,rig.hips,shorts);line(ctx,[h[0]-.13*h[3]*viewWidth,h[1]-h[3]*.04],[h[0]+.13*h[3]*viewWidth,h[1]-h[3]*.04],"#e9e8db",Math.max(2,h[3]*.025));});
 enqueue(rig.chest,()=>{capsule(ctx,h,ch,.13*h[3],.19*ch[3]*viewWidth,shirt);const neck=P(add(rig.head,[0,-.12,0]));capsule(ctx,ch,neck,.075*ch[3],.065*neck[3],skin);});
 enqueue(rig.head,()=>{
  const s=hd[3];
  const g=ctx.createRadialGradient(hd[0]-.035*s,hd[1]-.05*s,.01*s,hd[0],hd[1],.16*s);g.addColorStop(0,tint(skin,1.25));g.addColorStop(1,tint(skin,.67));
  ellipse(ctx,hd[0],hd[1],.091*s,.122*s,g);ellipse(ctx,hd[0],hd[1]-.078*s,.092*s,.049*s,kit.hair);
  const face=P(add(rig.head,[0,0,.087])),nose=P(add(rig.head,[0,-.012,.111]));if(face[2]<hd[2]){for(const side of [-1,1]){const eye=P(add(rig.head,[side*.035,.018,.084]));ellipse(ctx,eye[0],eye[1],.012*s,.006*s,"#222831");}ellipse(ctx,nose[0],nose[1],.013*s,.018*s,tint(skin,.86));const mouth=P(add(rig.head,[0,-.049,.086]));line(ctx,[mouth[0]-.024*s,mouth[1]],[mouth[0]+.024*s,mouth[1]],tint(skin,.55),Math.max(1,.006*s));}
 });
 for(const [i,arm] of rig.arms.entries()){limb(arm[0],arm[1],.063,.048,skin);limb(arm[1],arm[2],.047,.039,skin);const a=P(arm[1]),b=P(arm[2]);enqueue(arm[2],()=>glove(ctx,a,b,.079*b[3],gloves,(i===0?1:-1)*rig.lead));}
 ctx.save();if(ghost)ctx.globalAlpha=.38;
 parts.sort((a,b)=>b[0]-a[0]);for(const [,draw]of parts)draw();ctx.restore();
 return rig;
}
const PLAYER={skin:"#b9815c",shirt:"#283c50",shorts:"#263b54",gloves:"#a6d94e",hair:"#222127"};
const PARTNER={skin:"#916044",shirt:"#702e3a",shorts:"#3b303e",gloves:"#d63f4c",hair:"#1e1a1a"};
export function drawArena(ctx,frame,{camera=3,tick=0,ghost=null,guides=true,reduced=false,solo=false}={}){
 const W=960,H=540,project=cameraProject(camera);
 const bg=ctx.createLinearGradient(0,0,0,H);bg.addColorStop(0,"#090e18");bg.addColorStop(.6,"#1d2d40");bg.addColorStop(1,"#111b27");ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
 for(let i=0;i<7;i++){const x=70+i*137;ellipse(ctx,x,58,43,5,"#cbd9e8");const glow=ctx.createRadialGradient(x,58,1,x,58,100);glow.addColorStop(0,"#d1e5ff22");glow.addColorStop(1,"#d1e5ff00");ellipse(ctx,x,58,100,100,glow);}
 const corners=[[-2.4,0,-2.5],[2.4,0,-2.5],[2.4,0,2.5],[-2.4,0,2.5]];
 // Avoid extreme near-plane projections in first-person view.
 if(camera!==0){polygon(ctx,corners.map(project),"#30465b");for(let i=-2;i<=2;i++){line(ctx,project([i,.006,-2.4]),project([i,.006,2.4]),"#ffffff0b");line(ctx,project([-2.35,.006,i]),project([2.35,.006,i]),"#ffffff0b");}}
 else{polygon(ctx,[[0,325],[960,325],[960,540],[0,540]],"#30465b");}
 const backEdges=camera===1?[1,2]:camera===2?[0,3]:[2];
 const ropes=edges=>{for(const i of edges){const a=corners[i],b=corners[(i+1)%4];for(const y of [.48,.82,1.15]){const A=project([a[0],y,a[2]]),B=project([b[0],y,b[2]]);if(A[2]>.2&&B[2]>.2)line(ctx,A,B,y===.82?"#bd4957":"#b5c3d0",3);} }};
 ropes(backEdges);
 for(const c of corners){const a=project(c),b=project(add(c,[0,1.35,0]));if(a[2]>.3&&b[2]>.3)line(ctx,a,b,"#5d7186",12);}
 const gap=clamp(frame.distance||1.8,1.1,2.5),player=[(frame.lateral||0)*.65,0,solo?0:-gap/2],partner=[0,0,gap/2];
 const shadow=root=>{const p=project(root);ellipse(ctx,p[0],p[1],p[3]*.28,p[3]*.1,"#07101a77");};
 if(!solo)shadow(partner);if(camera!==0)shadow(player);
 if(guides&&camera!==0){for(const x of [-.19,.19]){const a=project(add(player,[x,.01,x<0?.245:-.24]));ellipse(ctx,a[0],a[1],a[3]*.08,a[3]*.04,"#a6d94e88");}if(!solo)line(ctx,project([player[0],.01,player[2]]),project([0,.01,partner[2]]),"#6ce4ee55",2);}
 const drawPlayer=()=>boxer(ctx,project,player,0,frame.player,frame.stance,tick,PLAYER,false,reduced);
 const drawPartner=()=>boxer(ctx,project,partner,Math.PI,frame.partner,1,tick+15,PARTNER,false,reduced);
 if(camera===0){
  if(!solo)drawPartner();
  const rig=pose(frame.player,frame.stance,tick,reduced);
  // First-person arms use the same joint positions with a camera-space projection.
  const view=(p)=>[480+p[0]*550,560-(p[1]-1.0)*320-p[2]*165,0,410];
  for(const arm of rig.arms){const a=view(arm[0]),b=view(arm[1]),c=view(arm[2]);const start=[a[0]+(a[0]<480?-140:140),H+65];capsule(ctx,start,b,31,23,PLAYER.skin);capsule(ctx,b,c,23,17,PLAYER.skin);glove(ctx,b,c,35,PLAYER.gloves,(arm===rig.arms[0]?1:-1)*rig.lead);}
  if(ghost){ctx.save();ctx.globalAlpha=.35;for(const [i,arm] of pose(ghost.player,ghost.stance,tick,true).arms.entries())glove(ctx,view(arm[1]),view(arm[2]),35,"#6ce4ee",(i===0?1:-1)*ghost.stance);ctx.restore();}
 }else{
  if(ghost)boxer(ctx,project,[(ghost.lateral||0)*.65,0,-clamp(ghost.distance||gap,1.1,2.5)/2],0,ghost.player,ghost.stance,tick,PLAYER,true,true);
  if(solo)drawPlayer();else if(project(player)[2]>project(partner)[2]){drawPlayer();drawPartner();}else{drawPartner();drawPlayer();}
 }
 ctx.fillStyle="#dbe5f1";ctx.font="700 13px system-ui";ctx.fillText("CORNER COACH  /  "+["FIRST PERSON","LEFT SIDE","RIGHT SIDE","STANCE"][camera],24,28);
 ctx.fillStyle="#101722cc";ctx.fillRect(0,510,W,30);ctx.fillStyle="#edf2fa";ctx.font="700 15px system-ui";ctx.fillText(frame.phase+(solo?" · SOLO TECHNIQUE":" · "+frame.pattern),24,530);
}
