const $=id=>document.getElementById(id);
const defaults={stance:0,difficulty:0,speed:"1",adaptive:false,voice:false,reduced:false,guides:true,loop:false,ghost:true,keys:"jkuinmwsadfhqezc",best:[0,0,0,0],medals:[0,0,0,0]};
let prefs={...defaults};
try{prefs={...defaults,...JSON.parse(localStorage.getItem("cornercoach.v1")||"{}")};}catch{}
if(typeof prefs.keys!=="string"||!/^[a-z]{16}$/.test(prefs.keys)||new Set(prefs.keys).size!==16)prefs.keys=defaults.keys;
for(const k of ["best","medals"])if(!Array.isArray(prefs[k])||prefs[k].length!==4)prefs[k]=[0,0,0,0];
const save=()=>{try{localStorage.setItem("cornercoach.v1",JSON.stringify(prefs));}catch{}};
let api,catalog,state,mode=0,camera=3,playing=false,started=false,markIn=null,markOut=null,acc=0,lastTime=0,lastSpeech="",seed=419227;
const decoder=new TextDecoder();
function read(fn){const ptr=fn(),len=api.cc_len();return JSON.parse(decoder.decode(new Uint8Array(api.memory.buffer,ptr,len)));}
function refresh(){state=read(api.cc_state);}
function selectMode(m){mode=m;camera=m===0?3:0;const entries=m===0?[...catalog.drills.map((x,i)=>[x,16+i]),...catalog.moves.map((x,i)=>[x.name,i])]: (m===1?catalog.drills:catalog.stages).map((x,i)=>[x,i]);$("exercise").replaceChildren(...entries.map(([name,value])=>new Option(name,value)));setup();}
function setup(){playing=false;started=false;acc=0;markIn=markOut=null;stopVoice();api.cc_setup(mode,+$("exercise").value,+$("stance").value,+$("difficulty").value,+$("adaptive").checked,seed++);refresh();render();}
function stopVoice(){if("speechSynthesis"in window)window.speechSynthesis.cancel();lastSpeech="";}
function speak(cue){if(!$("voice").checked||!("speechSynthesis"in window)||cue===lastSpeech)return;lastSpeech=cue;window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(cue);u.rate=1;window.speechSynthesis.speak(u);}
function toggle(){if(!api)return;if(state.finished){if(state.suspended){api.cc_back();refresh();playing=false;render();return;}setup();}if(state.kind!=="session"&&state.cursor>=bounds()[1]){api.cc_seek(bounds()[0]);refresh();}playing=!playing;started=true;acc=0;if(playing)speak(state.cue);else stopVoice();render();}
function action(i){if(api&&playing&&state.kind==="session"&&!state.finished){api.cc_input(i);refresh();render();}}
function bounds(){return state.kind==="replay"&&markIn!==null&&markOut!==null&&markIn!==markOut?[Math.min(markIn,markOut),Math.max(markIn,markOut)]:[0,state.max??0];}
function replay(missed){if(api.cc_replay(+missed)){playing=false;stopVoice();markIn=markOut=null;refresh();render();}}
function retry(){if(state.kind!=="replay")return;let [a,b]=bounds();if(markIn===null||markOut===null)a=b=0;if(api.cc_retry(a,b,seed++)){playing=true;started=true;markIn=markOut=null;refresh();render();}}
function back(){playing=false;stopVoice();api.cc_back();markIn=markOut=null;refresh();render();}
function mark(which){if(state.kind!=="replay")return;if(which===0)markIn=state.cursor;else markOut=state.cursor;render();}
function render(){
 const live=state.kind==="session",rep=state.kind==="replay",s=state;
 document.querySelectorAll("[data-mode]").forEach(b=>b.setAttribute("aria-pressed",+b.dataset.mode===mode));
 document.querySelectorAll("[data-camera]").forEach(b=>b.setAttribute("aria-pressed",+b.dataset.camera===camera));
 $("phase").textContent=s.frame.phase;$("cue").textContent=s.cue;$("detail").textContent=live?(s.adjustment||s.description):rep?(s.clean?"Clean rep":"Missed rep")+" • "+s.inputs.length+" recorded inputs":"Watch the movement, then try a drill.";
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
const ctx=$("ring").getContext("2d"),W=960,H=540;
function line(x,y,a,b,color,width=4){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.stroke();}
function oval(x,y,rx,ry,color){ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();}
function fighter(x,y,scale,facing,m,color,alpha=1,front=false){
 ctx.save();ctx.globalAlpha=alpha;ctx.translate(x,y);ctx.scale(scale*facing,scale);const id=m?.move??-1,p=Math.sin(Math.PI*(m?.progress??0));
 let dx=(id===12?-25:id===13?25:id===14||id===15?12:0)*p,dy=(id===14||id===15?36:id===12||id===13?12:0)*p;
 if(id>=6&&id<=10)ctx.translate((id===7||id===8?-1:1)*28*p,0);
 oval(0,6,60,12,"#080c13");line(-22,-104,-39,-47,"#506278",22);line(-39,-47,-50,0,"#93a2b5",17);line(24,-104,39,-47,"#43536b",22);line(39,-47,52,0,"#93a2b5",17);
 oval(-55,0,21,8,"#131b28");oval(56,0,21,8,"#131b28");
 oval(0,-155+dy,46,65,"#40536b");oval(dx,-228+dy,29,33,"#c19c86");oval(dx+8,-235+dy,22,24,"#253443");
 let l=[-29,-190+dy],r=[44,-185+dy];if(id>=0&&id<6){let hand=id%2===0?l:r;hand[0]+=105*p;hand[1]+=(id>=4?-48:id>=2?14:-6)*p;}if(id===11){l[1]-=32*p;r[1]-=32*p;}
 line(-35,-177+dy,-52,-151+dy,"#8193a9",17);line(-52,-151+dy,...l,"#8193a9",17);line(35,-176+dy,53,-150+dy,"#8193a9",17);line(53,-150+dy,...r,"#8193a9",17);
 oval(...l,24,20,color);oval(...r,24,20,color);
 if($("guides").checked){line(-75,12,75,12,"#c9f46d88",2);line(-18,-218+dy,18,-218+dy,"#6ce4ee77",2);}
 ctx.restore();
}
function draw(f,ghost){
 const gradient=ctx.createLinearGradient(0,0,0,H);gradient.addColorStop(0,"#101b2a");gradient.addColorStop(1,"#24364a");ctx.fillStyle=gradient;ctx.fillRect(0,0,W,H);
 ctx.fillStyle="#26374a";ctx.beginPath();ctx.moveTo(165,168);ctx.lineTo(795,168);ctx.lineTo(930,490);ctx.lineTo(30,490);ctx.closePath();ctx.fill();
 for(const h of [0,24,48]){line(50,150+h,910,150+h,"#637791",3);line(50,150+h,30,420+h,"#637791",3);line(910,150+h,930,420+h,"#637791",3);}
 for(const [x,y]of [[50,150],[910,150],[30,420],[930,420]])line(x,y-24,x,y+70,"#a8b6c7",12);
 ctx.fillStyle="#8397af";ctx.font="bold 13px system-ui";ctx.fillText("CORNER COACH  /  "+["FIRST PERSON","LEFT SIDE","RIGHT SIDE","STANCE"][camera],30,35);
 const mirror=f.stance,dist=Math.max(90,Math.min(230,f.distance*75));
 if(camera===0){fighter(480,390,1.08,-1,f.partner,"#e75f64");const m=f.player,p=Math.sin(Math.PI*(m?.progress??0)),shift=$("reduced").checked?0:f.lateral*45;let left=340+shift,right=620+shift,yy=492;if(m?.move<6){if(m.move%2===0)left+=85*p;else right-=85*p;yy-=115*p;}oval(left,yy,58,43,"#c9f46d");oval(right,yy,58,43,"#c9f46d");if(ghost)oval(480+(ghost.lateral||0)*45,480,40,22,"#6ce4ee70");}
 else {const sign=camera===2?-1:1;const px=480-dist*sign+(f.lateral||0)*45*mirror,ox=480+dist*sign;if(ghost)fighter(480-dist*sign+ghost.lateral*45,430,.95,sign*mirror,ghost.player,"#6ce4ee",.42);fighter(ox,400,.88,-sign,f.partner,"#e75f64");fighter(px,camera===3?442:430,.95,sign*mirror,f.player,"#c9f46d");}
 ctx.fillStyle="#edf2fa";ctx.font="700 16px system-ui";ctx.fillText(f.phase+" · "+f.pattern,30,515);
}
function tick(now){const delta=lastTime?Math.min(100,now-lastTime):0;lastTime=now;
 if(playing&&api){acc+=delta*(mode===2&&state.kind==="session"?1:+$("speed").value)*60/1000;let n=Math.floor(acc);acc-=n;if(n>0){
 if(state.kind!=="session"){const [a,b]=bounds();let next=state.cursor+n;if(next>=b){if($("loop").checked)next=a+(next-a)%Math.max(1,b-a+1);else{next=b;playing=false;}}api.cc_seek(next);}else api.cc_tick(n);
 refresh();if(state.finished)playing=false;if(playing)speak(state.cue);else stopVoice();render();}}
 requestAnimationFrame(tick);
}
function pads(){ $("pads").replaceChildren(...catalog.moves.map((m,i)=>{const b=document.createElement("button"),k=document.createElement("kbd");k.textContent=prefs.keys[i].toUpperCase();b.append(k,document.createTextNode(m.name));b.addEventListener("click",()=>action(i));b.title=m.cue;return b;}));}
async function init(){try{
 const response=await fetch("./cornercoach_web.wasm");if(!response.ok)throw new Error("WASM not found ("+response.status+")");
 api=(await WebAssembly.instantiate(await response.arrayBuffer(),{})).instance.exports;catalog=read(api.cc_catalog);
 for(const key of ["stance","difficulty","speed"]){$(key).value=prefs[key];if(!$(key).value)$(key).selectedIndex=0;$(key).addEventListener("change",()=>{prefs[key]=$(key).value;save();if(key!=="speed")setup();});}
 for(const key of ["adaptive","voice","reduced","guides","loop","ghost"]){$(key).checked=!!prefs[key];$(key).addEventListener("change",()=>{prefs[key]=$(key).checked;save();if(key==="adaptive")setup();else{if(key==="voice"&&!prefs.voice)stopVoice();render();}});}
 if(!("speechSynthesis"in window)){$("voice").disabled=true;$("voice").checked=false;}
 document.querySelectorAll("[data-mode]").forEach(b=>b.onclick=()=>selectMode(+b.dataset.mode));document.querySelectorAll("[data-camera]").forEach(b=>b.onclick=()=>{camera=+b.dataset.camera;render();});
 $("exercise").onchange=setup;$("play").onclick=toggle;$("reset").onclick=setup;$("step").onclick=()=>{if(state.kind!=="session"){playing=false;stopVoice();api.cc_tick(1);refresh();render();}};
 $("seek").oninput=()=>{playing=false;stopVoice();api.cc_seek(+$("seek").value);refresh();render();};
 $("last").onclick=()=>replay(false);$("missed").onclick=()=>replay(true);$("back").onclick=back;$("retry").onclick=retry;$("markIn").onclick=()=>mark(0);$("markOut").onclick=()=>mark(1);
 $("heat").onclick=()=>{playing=false;stopVoice();$("heatmap").hidden=!$("heatmap").hidden;render();};
 $("remap").onclick=()=>{const x=prompt("Enter 16 unique lowercase letters, in the displayed move order:",prefs.keys);if(x===null)return;if(!/^[a-z]{16}$/.test(x)||new Set(x).size!==16){alert("Enter exactly 16 distinct lowercase letters.");return;}prefs.keys=x;save();pads();};
 document.addEventListener("keydown",e=>{if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;const key=e.key.toLowerCase();if(key===" "&&e.target.tagName!=="BUTTON"){e.preventDefault();toggle();}else if(/^[1-4]$/.test(key)){camera=+key-1;render();}else if(["f6","f7","f8"].includes(key)){e.preventDefault();if(key==="f8")retry();else mark(key==="f6"?0:1);}else{const i=prefs.keys.indexOf(key);if(key.length===1&&i>=0){e.preventDefault();action(i);}}});
 document.addEventListener("visibilitychange",()=>{if(document.hidden&&playing){playing=false;stopVoice();render();}});
 pads();selectMode(0);$("play").disabled=false;$("status").textContent="Rust engine ready";requestAnimationFrame(tick);
 }catch(error){$("status").textContent="Engine unavailable";$("cue").textContent="Could not load the training engine."; $("detail").textContent=String(error);console.error(error);}}
init();
