// Stable Rust move indices; presentation order is independent of simulation IDs.
export const LESSON_GROUPS=[
 {name:"1 · Fundamentals",ids:[11,6,7,8,9,10]},
 {name:"2 · Single punches",ids:[0,1,2,3,4,5]},
 {name:"3 · Single defensive movements",ids:[12,13,14,15]},
 {name:"4 · Defense + counter combinations",ids:[16,17,18]}
];
export const LESSON_ORDER=LESSON_GROUPS.flatMap(g=>g.ids);
export const isSolo=id=>Number.isInteger(id)&&id>=0&&id<16;
export function lessonName(catalog,id){return isSolo(id)?catalog.moves[id].name:catalog.drills[id-16];}
