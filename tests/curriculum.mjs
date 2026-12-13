import assert from "node:assert/strict";
import {LESSON_GROUPS,LESSON_ORDER,isSolo,lessonName} from "../site/curriculum.mjs";
assert.equal(LESSON_ORDER.length,19);assert.equal(new Set(LESSON_ORDER).size,19);
assert(LESSON_ORDER.slice(0,16).every(isSolo));assert(LESSON_ORDER.slice(16).every(i=>!isSolo(i)));
assert.equal(LESSON_ORDER[0],11);assert.deepEqual(LESSON_GROUPS[1].ids,[0,1,2,3,4,5]);
const catalog={moves:Array.from({length:16},(_,i)=>({name:String(i)})),drills:["A","B","C"]};
assert.equal(lessonName(catalog,0),"0");assert.equal(lessonName(catalog,16),"A");
console.log("Beginner-first curriculum and stable Rust move IDs passed");
