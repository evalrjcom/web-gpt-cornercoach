export const COMBOS=[[1,2],[1,1,2],[1,2,3],[2,3,2],[1,2,5],[1,2,3,2],[3,4,5,6],[1,2,3,4,5,6]];
export const comboFor=id=>COMBOS[id-19];
export const isCombo=id=>!!comboFor(id);
const durations=[25,31,33,33,33,33];
export function comboTimeline(numbers){let start=24;const steps=numbers.map(number=>{const duration=durations[number-1],step={number,start,duration};start+=duration+3;return step;});return {steps,max:start+24};}
export function comboState(numbers,tick,stance,catalog){
 const {steps,max}=comboTimeline(numbers),cursor=Math.max(0,Math.min(max,tick));
 const active=steps.findIndex(s=>cursor>=s.start&&cursor<s.start+s.duration);
 const step=steps[active],done=steps.filter(s=>cursor>=s.start+s.duration).length;
 const cue=step?step.number+" — "+catalog.moves[step.number-1].name:cursor<steps[0].start?"Ready — "+numbers.join(", "):done===steps.length?"Back to guard":"Return to guard";
 return {kind:"lesson",cursor,max,cue,combo:{numbers,active,done},frame:{stance,lateral:0,distance:1.8,player:step?{move:step.number-1,progress:(cursor-step.start)/step.duration}:null,partner:null,phase:step?"DEMO":done===steps.length?"RECOVER":"READY",pattern:"Combination"}};
}
