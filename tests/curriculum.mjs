import assert from "node:assert/strict";
import {LESSON_ORDER,isSolo,lessonName} from "../site/curriculum.mjs";
import {COMBOS,comboTimeline,comboState,isCombo} from "../site/combinations.mjs";
assert.equal(LESSON_ORDER.length,27);assert.equal(new Set(LESSON_ORDER).size,27);assert(LESSON_ORDER.slice(0,16).every(isSolo));assert(LESSON_ORDER.slice(16,24).every(isCombo));assert.equal(LESSON_ORDER[0],11);
const catalog={moves:Array.from({length:16},(_,i)=>({name:String(i)})),drills:["A","B","C"]};
assert.equal(lessonName(catalog,0),"1 · 0");assert.equal(lessonName(catalog,16),"A");
for(const numbers of COMBOS){const {max}=comboTimeline(numbers);for(const stance of [-1,1]){const seen=[];for(let t=0;t<=max;t++){const s=comboState(numbers,t,stance,catalog);assert.equal(s.frame.stance,stance);if(s.combo.active>=0&&s.frame.player.progress===0)seen.push(s.frame.player.move+1);}assert.deepEqual(seen,numbers);assert.equal(comboState(numbers,max,stance,catalog).combo.done,numbers.length);}}
console.log("Numbered combo sequence, timing and stance passed");
