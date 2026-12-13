import {comboFor,isCombo,comboState} from "./combinations.mjs";
import {LESSON_GROUPS,LESSON_ORDER,isSolo,lessonName} from "./curriculum.mjs";
import {drawArena} from "./boxer.mjs";
const $=id=>document.getElementById(id);
const defaults={stance:0,difficulty:0,speed:".65",adaptive:false,voice:false,reduced:false,guides:true,loop:false,ghost:true,keys:"jkuinmwsadfhqezc",best:[0,0,0,0],medals:[0,0,0,0]};
let prefs={...defaults};
try{prefs={...defaults,...JSON.parse(localStorage.getItem("cornercoach.v1")||"{}")};}catch{}
if(typeof prefs.keys!=="string"||!/^[a-z]{16}$/.test(prefs.keys)||new Set(prefs.keys).size!==16)prefs.keys=defaults.keys;
for(const k of ["best","medals"])if(!Array.isArray(prefs[k])||prefs[k].length!==4)prefs[k]=[0,0,0,0];
const save=()=>{try{localStorage.setItem("cornercoach.v1",JSON.stringify(prefs));}catch{}};
let api,catalog,state,mode=0,camera=3,playing=false,started=false,markIn=null,markOut=null,acc=0,lastTime=0,lastSpeech="",seed=419227;
const decoder=new TextDecoder();
function read(fn){const ptr=fn(),len=api.cc_len();return JSON.parse(decoder.decode(new Uint8Array(api.memory.buffer,ptr,len)));}
let comboCursor=0;
function refresh(){const c=mode===0&&comboFor(+$("exercise").value);state=c?comboState(c,comboCursor,+$("stance").value===1?-1:1,catalog):read(api.cc_state);}
function seek(t){if(mode===0&&isCombo(+$("exercise").value))comboCursor=t;else api.cc_seek(t);}
function advance(n){if(mode===0&&isCombo(+$("exercise").value))comboCursor+=n;else api.cc_tick(n);}
function selectMode(m){
 mode=m;camera=m===0?3:0;
 if(m===0){
  $("exercise").replaceChildren(...LESSON_GROUPS.map(group=>{
   const node=document.createElement("optgroup");node.label=group.name;
   node.append(...group.ids.map(id=>new Option(lessonName(catalog,id),id)));return node;
  }));
  $("exercise").value=String(LESSON_ORDER[0]);
 }else $("exercise").replaceChildren(...(m===1?catalog.drills:catalog.stages).map((name,i)=>new Option(name,i)));
 setup();
}
function moveLesson(delta){
 if(mode!==0)return;
 const i=LESSON_ORDER.indexOf(+$("exercise").value),next=LESSON_ORDER[i+delta];
 if(next!==undefined){$("exercise").value=String(next);setup();}
}
function setup(){comboCursor=0;playing=false;started=false;acc=0;markIn=markOut=null;stopVoice();api.cc_setup(mode,+$("exercise").value,+$("stance").value,+$("difficulty").value,+$("adaptive").checked,seed++);refresh();render();}
function stopVoice(){if("speechSynthesis"in window)window.speechSynthesis.cancel();lastSpeech="";}
function speak(cue){if(!$("voice").checked||!("speechSynthesis"in window)||cue===lastSpeech)return;lastSpeech=cue;window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(cue);u.rate=1;window.speechSynthesis.speak(u);}
function toggle(){if(!api)return;if(state.finished){if(state.suspended){api.cc_back();refresh();playing=false;render();return;}setup();}if(state.kind!=="session"&&state.cursor>=bounds()[1]){seek(bounds()[0]);refresh();}playing=!playing;started=true;acc=0;if(playing)speak(state.cue);else stopVoice();render();}
function action(i){
 if(!api)return;
 if(mode===0){$("exercise").value=String(i);setup();toggle();return;}
 if(playing&&state.kind==="session"&&!state.finished){api.cc_input(i);refresh();render();}
}
function bounds(){return state.kind==="replay"&&markIn!==null&&markOut!==null&&markIn!==markOut?[Math.min(markIn,markOut),Math.max(markIn,markOut)]:[0,state.max??0];}
function replay(missed){if(api.cc_replay(+missed)){playing=false;stopVoice();markIn=markOut=null;refresh();render();}}
function retry(){if(state.kind!=="replay")return;let [a,b]=bounds();if(markIn===null||markOut===null)a=b=0;if(api.cc_retry(a,b,seed++)){playing=true;started=true;markIn=markOut=null;refresh();render();}}
function back(){playing=false;stopVoice();api.cc_back();markIn=markOut=null;refresh();render();}
function mark(which){if(state.kind!=="replay")return;if(which===0)markIn=state.cursor;else markOut=state.cursor;render();}
function render(){
 const live=state.kind==="session",rep=state.kind==="replay",s=state;
 const lesson=+$("exercise").value,index=LESSON_ORDER.indexOf(lesson);
 const combo=mode===0?s.combo:null;
 $("comboStrip").hidden=!combo;
 if(combo){const strip=$("comboStrip");if(strip.dataset.sequence!==combo.numbers.join("-")){strip.dataset.sequence=combo.numbers.join("-");strip.replaceChildren(...combo.numbers.map(n=>{const el=document.createElement("span");el.textContent=n+" · "+catalog.moves[n-1].name;return el;}));}Array.from(strip.children).forEach((el,i)=>{el.classList.toggle("active",i===combo.active);el.classList.toggle("done",i<combo.done);});}
 $("lessonNav").hidden=mode!==0;$("previousLesson").disabled=index<=0;$("nextLesson").disabled=index>=LESSON_ORDER.length-1;
 $("lessonProgress").textContent=mode===0?"Lesson "+(index+1)+" / "+LESSON_ORDER.length+" · "+lessonName(catalog,lesson):"";
 document.querySelectorAll("[data-mode]").forEach(b=>b.setAttribute("aria-pressed",+b.dataset.mode===mode));
 document.querySelectorAll("[data-camera]").forEach(b=>b.setAttribute("aria-pressed",+b.dataset.camera===camera));
 $("phase").textContent=s.frame.phase;$("cue").textContent=s.cue;$("detail").textContent=live?(s.adjustment||s.description):rep?(s.clean?"Clean rep":"Missed rep")+" • "+s.inputs.length+" recorded inputs":(combo?"Follow the highlighted punch numbers in order.":isSolo(lesson)?"Practice one movement at a time. Return to guard before repeating.":"Combine the defense, counter and guard reset.");
 $("play").textContent=playing?"Pause":live?(s.finished?"New round":started?"Resume":"Start round"):"Play";
 $("step").disabled=live;$("seek").disabled=live;$("loop").disabled=live;
 $("seek").max=s.max??0;$("seek").value=s.cursor??0;
 for(const id of ["markIn","markOut","retry","ghost"])$(id).disabled=!rep;
 $("last").disabled=!live||!s.last;$("missed").disabled=!live||!s.missed;$("back").disabled=!rep&&!s.suspended;
 $("marks").textContent=rep?"In: "+(markIn??"—")+" / Out: "+(markOut??"—"):"";
 $("speed").disabled=mode===2&&live;$("adaptive").disabled=mode!==1||started;
 $("stance").disabled=started&&live;$("difficulty").disabled=mode===0||started&&live;
 $("score").textContent=s.score??"—";$("streak").textContent=s.streak??"—";
 $("time").textContent=live?Math.max(0,(s.limit-s.elapsed)/60).toFixed(1)+"s":"—";
 $("medal").textContent=live&&mode===2?["—","Bronze","Silver","Gold"][s.medal]:"—";
 $("goal").textContent=live?s.description+" • "+s.done+"/"+s.goal:"";
 $("heat").disabled=!live;
 if(!live)$("heatmap").hidden=true;
 if(live&&!$("heatmap").hidden){const table=document.createElement("table");for(const row of [["Attack","Early","Late","Range"],...s.errors.map(e=>[e.name,e.early,e.late,e.range])]){const tr=table.insertRow();for(const item of row)tr.insertCell().textContent=item;}$("heatmap").replaceChildren(table);}
 if(live&&s.finished&&mode===2&&!s.suspended){const i=+$("exercise").value;prefs.best[i]=Math.max(prefs.best[i]||0,s.score);prefs.medals[i]=Math.max(prefs.medals[i]||0,s.medal);save();}
 $("record").textContent=mode===2?"Local best: "+(prefs.best[+$("exercise").value]||0)+" pts · "+(["—","Bronze","Silver","Gold"][prefs.medals[+$("exercise").value]]||"—"):"";
 draw(s.frame,rep&&$("ghost").checked?s.ghost:null);
}
const canvas=$("ring"),fallback=$("ringFallback"),ctx=fallback.getContext("2d");
let studio=null,studioError=false;
function draw(f,ghost){
 const options={camera,tick:state.elapsed??state.cursor??0,ghost,guides:$("guides").checked,reduced:$("reduced").checked,solo:mode===0&&(isSolo(+$("exercise").value)||isCombo(+$("exercise").value))};
 if(studio&&!studioError&&$("graphics").value==="3d"){
  try{canvas.hidden=false;fallback.hidden=true;studio.draw(f,options);return;}catch(e){console.warn("3D renderer failed",e);studioError=true;}
 }
 canvas.hidden=true;fallback.hidden=false;drawArena(ctx,f,options);
}
async function loadStudio(){
 try{const {createStudio}=await import("./studio3d.mjs");studio=createStudio(canvas);
 $("graphics").disabled=false;$("graphicsNote").textContent="Studio 3D · real-time lighting and shadows";
 if(state)render();
 }catch(e){console.warn("WebGL unavailable",e);$("graphics").value="2d";$("graphicsNote").textContent="Compatibility graphics · WebGL unavailable";}
}
canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();studioError=true;$("graphics").value="2d";$("graphicsNote").textContent="Compatibility graphics · GPU context lost";if(state)render();});
$("graphics").onchange=()=>{if(state)render();};

function tick(now){const delta=lastTime?Math.min(100,now-lastTime):0;lastTime=now;
 if(playing&&api){acc+=delta*(mode===2&&state.kind==="session"?1:+$("speed").value)*60/1000;let n=Math.floor(acc);acc-=n;if(n>0){
 if(state.kind!=="session"){const [a,b]=bounds();let next=state.cursor+n;if(next>=b){if($("loop").checked)next=a+(next-a)%Math.max(1,b-a+1);else{next=b;playing=false;}}seek(next);}else api.cc_tick(n);
 refresh();if(state.finished)playing=false;if(playing)speak(state.cue);else stopVoice();render();}}
 requestAnimationFrame(tick);
}
function pads(){ $("pads").replaceChildren(...catalog.moves.map((m,i)=>{const b=document.createElement("button"),k=document.createElement("kbd");k.textContent=(i<6?(i+1)+" / ":"")+prefs.keys[i].toUpperCase();b.append(k,document.createTextNode(m.name));b.addEventListener("click",()=>action(i));b.title=m.cue;return b;}));}
async function init(){try{
 const response=await fetch("./cornercoach_web.wasm");if(!response.ok)throw new Error("WASM not found ("+response.status+")");
 api=(await WebAssembly.instantiate(await response.arrayBuffer(),{})).instance.exports;catalog=read(api.cc_catalog);
 for(const key of ["stance","difficulty","speed"]){$(key).value=prefs[key];if(!$(key).value)$(key).selectedIndex=0;$(key).addEventListener("change",()=>{prefs[key]=$(key).value;save();if(key!=="speed")setup();});}
 for(const key of ["adaptive","voice","reduced","guides","loop","ghost"]){$(key).checked=!!prefs[key];$(key).addEventListener("change",()=>{prefs[key]=$(key).checked;save();if(key==="adaptive")setup();else{if(key==="voice"&&!prefs.voice)stopVoice();render();}});}
 if(!("speechSynthesis"in window)){$("voice").disabled=true;$("voice").checked=false;}
 document.querySelectorAll("[data-mode]").forEach(b=>b.onclick=()=>selectMode(+b.dataset.mode));document.querySelectorAll("[data-camera]").forEach(b=>b.onclick=()=>{camera=+b.dataset.camera;render();});
 $("previousLesson").onclick=()=>moveLesson(-1);$("nextLesson").onclick=()=>moveLesson(1);
 $("exercise").onchange=setup;$("play").onclick=toggle;$("reset").onclick=setup;$("step").onclick=()=>{if(state.kind!=="session"){playing=false;stopVoice();advance(1);refresh();render();}};
 $("seek").oninput=()=>{playing=false;stopVoice();seek(+$("seek").value);refresh();render();};
 $("last").onclick=()=>replay(false);$("missed").onclick=()=>replay(true);$("back").onclick=back;$("retry").onclick=retry;$("markIn").onclick=()=>mark(0);$("markOut").onclick=()=>mark(1);
 $("heat").onclick=()=>{playing=false;stopVoice();$("heatmap").hidden=!$("heatmap").hidden;render();};
 $("remap").onclick=()=>{const x=prompt("Enter 16 unique lowercase letters, in the displayed move order:",prefs.keys);if(x===null)return;if(!/^[a-z]{16}$/.test(x)||new Set(x).size!==16){alert("Enter exactly 16 distinct lowercase letters.");return;}prefs.keys=x;save();pads();};
 document.addEventListener("keydown",e=>{if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;const key=e.key.toLowerCase();if(key===" "&&e.target.tagName!=="BUTTON"){e.preventDefault();toggle();}else if(/^[1-6]$/.test(key)){e.preventDefault();action(+key-1);}else if(/^f[1-4]$/.test(key)){e.preventDefault();camera=+key[1]-1;render();}else if(["f6","f7","f8"].includes(key)){e.preventDefault();if(key==="f8")retry();else mark(key==="f6"?0:1);}else{const i=prefs.keys.indexOf(key);if(key.length===1&&i>=0){e.preventDefault();action(i);}}});
 document.addEventListener("visibilitychange",()=>{if(document.hidden&&playing){playing=false;stopVoice();render();}});
 pads();selectMode(0);$("play").disabled=false;$("status").textContent="Rust engine ready";requestAnimationFrame(tick);void loadStudio();
 }catch(error){$("status").textContent="Engine unavailable";$("cue").textContent="Could not load the training engine."; $("detail").textContent=String(error);console.error(error);}}
init();
