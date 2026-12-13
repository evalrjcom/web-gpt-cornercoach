import assert from "node:assert/strict";
import {pose,chain,drawArena,gloveBasis} from "../site/boxer.mjs";
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
for(const stance of [-1,1])for(let move=-1;move<16;move++)for(let t=0;t<=100;t++){
 const r=pose(move<0?null:{move,progress:t/100},stance,t);
 for(const [chains,length] of [[r.arms,.32],[r.legs,.46]])for(const c of chains){assert(c.flat().every(Number.isFinite));assert(Math.abs(dist(c[0],c[1])-length)<1e-8);assert(Math.abs(dist(c[1],c[2])-length)<1e-8);}
}
const idle=pose(null,1,0,true),jab=pose({move:0,progress:.4},1,0,true),cross=pose({move:1,progress:.4},1,0,true),bob=pose({move:14,progress:.4},1,0,true);
assert(jab.arms[0][2][2]>idle.arms[0][2][2]);assert(cross.turn>idle.turn);assert(bob.head[1]<idle.head[1]-.15);
assert.deepEqual(pose({move:0,progress:0},1,0,true),idle);
assert.deepEqual(pose({move:0,progress:1},1,0,true),idle);
// Exercise the rendering API with a strict finite-coordinate mock; no browser required.
const gradient={addColorStop(){}};
const ctx=new Proxy({}, {get(o,k){if(k in o)return o[k];if(k==="createLinearGradient"||k==="createRadialGradient")return (...a)=>{assert(a.every(Number.isFinite));return gradient;};return (...a)=>{assert(a.filter(x=>typeof x==="number").every(Number.isFinite));};}});
for(let camera=0;camera<4;camera++)for(let move=0;move<16;move++)drawArena(ctx,{stance:1,lateral:0,distance:1.8,player:{move,progress:.4},partner:{move,progress:.6},phase:"DEMO",pattern:"Jab"},{camera,tick:60});
console.log("Procedural skeleton, fixed limb lengths, action poses and four camera render paths passed");

for(const elbow of [[0,1],[1,0],[0,-1],[-1,0],[1,1],[0,0]])for(const hand of [-1,1]){
 const {angle,forward,thumb}=gloveBasis(elbow,[0,0],hand);
 // Rotated local negative Y (knuckles) must point away from elbow.
 assert(Math.abs(Math.sin(angle)-forward[0])<1e-9);
 assert(Math.abs(-Math.cos(angle)-forward[1])<1e-9);
 assert.equal(thumb,hand);
}
for(let camera=0;camera<4;camera++)drawArena(ctx,{stance:-1,lateral:0,distance:1.8,player:{move:0,progress:.4},partner:null,phase:"DEMO",pattern:"Jab"},{camera,solo:true});
