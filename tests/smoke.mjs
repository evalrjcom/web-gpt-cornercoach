import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
const {instance:{exports:e}}=await WebAssembly.instantiate(await readFile(new URL("../site/cornercoach_web.wasm",import.meta.url)),{});
const read=fn=>{const p=fn();return JSON.parse(new TextDecoder().decode(new Uint8Array(e.memory.buffer,p,e.cc_len())));};
const c=read(e.cc_catalog);assert.equal(c.moves.length,16);assert.equal(c.drills.length,3);assert.equal(c.stages.length,4);
for(let i=0;i<19;i++){e.cc_setup(0,i,0,0,0,1);e.cc_seek(999);const s=read(e.cc_state);assert.equal(s.cursor,c.lessonTicks-1);assert.equal(s.kind,"lesson");}
e.cc_setup(0,16,1,0,0,1);assert.equal(read(e.cc_state).frame.stance,-1);
for(let mode=1;mode<=2;mode++){e.cc_setup(mode,0,0,0,1,42);for(let i=0;i<100;i++){e.cc_tick(120);if(read(e.cc_state).finished)break;}const s=read(e.cc_state);assert(s.elapsed>0);assert.equal(s.errors.length,5);assert(s.last);assert.equal(e.cc_replay(0),1);assert.equal(read(e.cc_state).kind,"replay");e.cc_seek(99999);assert.equal(read(e.cc_state).cursor,read(e.cc_state).max);assert.equal(e.cc_retry(0,0,1),1);assert.equal(read(e.cc_state).kind,"session");e.cc_back();assert.equal(read(e.cc_state).elapsed,s.elapsed);}
console.log("WASM catalog, lessons, timing, replay and retry passed");
