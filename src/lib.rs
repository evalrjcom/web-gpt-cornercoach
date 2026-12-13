pub mod lesson;
pub mod sim;
use lesson::{MOVES, DRILL_NAMES, Stage, Stance};
use sim::{Session, Round, DRILLS, Difficulty, Frame, Motion, Pattern, Rep, LESSON_TICKS};
use serde_json::{json, Value};
use std::cell::RefCell;

#[derive(Default)]
struct Engine {
    session: Option<Session>,
    suspended: Option<Session>,
    replay: Option<Rep>,
    ghost: Option<Rep>,
    cursor: usize,
    lesson: usize,
    stance: Stance,
    difficulty: usize,
}
thread_local! {
    static ENGINE: RefCell<Engine> = RefCell::new(Engine::default());
    static OUTPUT: RefCell<Vec<u8>> = const { RefCell::new(Vec::new()) };
}
fn motion(m: Option<Motion>) -> Value {
    m.map_or(Value::Null, |m| json!({"move":MOVES.iter().position(|x| *x==m.action), "progress":m.progress}))
}
fn frame(f: Frame) -> Value {
    json!({"stance":f.stance.mirror(),"lateral":f.lateral,"distance":f.distance,
        "player":motion(f.player),"partner":motion(f.partner),"phase":f.phase.name(),"pattern":f.pattern.attack_name()})
}
fn output(v: Value) -> u32 {
    OUTPUT.with(|o| { let mut o=o.borrow_mut(); *o=v.to_string().into_bytes(); o.as_ptr() as u32 })
}
#[unsafe(no_mangle)]
pub extern "C" fn cc_len() -> u32 { OUTPUT.with(|o| o.borrow().len() as u32) }
#[unsafe(no_mangle)]
pub extern "C" fn cc_catalog() -> u32 {
    output(json!({"moves":MOVES.iter().map(|m|json!({"name":m.name(),"cue":m.cue()})).collect::<Vec<_>>(),
    "drills":DRILL_NAMES,"stages":Stage::ALL.map(|s|s.name()),"lessonTicks":LESSON_TICKS}))
}
#[unsafe(no_mangle)]
pub extern "C" fn cc_setup(mode:u32, choice:u32, southpaw:u32, difficulty:u32, adaptive:u32, seed:u32) {
    ENGINE.with(|e| {
        let mut e=e.borrow_mut();
        let stance=if southpaw==0 {Stance::Orthodox} else {Stance::Southpaw};
        let d=(difficulty as usize).min(2);
        let index=choice as usize;
        *e=Engine{stance,difficulty:d,lesson:index.min(MOVES.len()+DRILLS.len()-1),..Engine::default()};
        let round=match mode {
            1 => { let p=DRILLS[index.min(DRILLS.len()-1)]; Some(if adaptive!=0 {Round::Adaptive(p)} else {Round::Drill(p)}) },
            2 => Some(Round::Challenge(Stage::ALL[index.min(3)])),
            _ => None,
        };
        if let Some(r)=round {e.session=Some(Session::new(r,stance,Difficulty::ALL[d],seed as u64));}
    });
}
#[unsafe(no_mangle)]
pub extern "C" fn cc_tick(n:u32) {
    ENGINE.with(|e| {
        let mut e=e.borrow_mut();
        for _ in 0..n.min(120) {
            if let Some(r)=&e.replay {e.cursor=(e.cursor+1).min(r.frames.len().saturating_sub(1));}
            else if let Some(s)=&mut e.session {if !s.finished {s.tick();}}
            else {e.cursor=(e.cursor+1).min(LESSON_TICKS as usize-1);}
        }
    });
}
#[unsafe(no_mangle)]
pub extern "C" fn cc_seek(tick:u32) {
    ENGINE.with(|e| {let mut e=e.borrow_mut(); if e.replay.is_some() || e.session.is_none() {
        let max=e.replay.as_ref().map_or(LESSON_TICKS as usize,|r|r.frames.len()).saturating_sub(1);
        e.cursor=(tick as usize).min(max);
    }});
}
#[unsafe(no_mangle)]
pub extern "C" fn cc_input(action:u32) {
    ENGINE.with(|e| {let mut e=e.borrow_mut(); if e.replay.is_none() {
        if let (Some(s),Some(&m))=(&mut e.session,MOVES.get(action as usize)) {if !s.finished{s.input(m);}}
    }});
}
#[unsafe(no_mangle)]
pub extern "C" fn cc_replay(missed:u32) -> u32 {
    ENGINE.with(|e| {
        let mut e=e.borrow_mut();
        let Some(s)=&e.session else{return 0};
        let Some(r)=(if missed!=0{&s.missed}else{&s.last}).clone() else{return 0};
        if r.frames.is_empty(){return 0;}
        let ghost=s.clean_reference(&r).cloned().or_else(||r.recorded_reference()).or_else(||r.reference(Difficulty::ALL[e.difficulty]));
        e.replay=Some(r); e.ghost=ghost; e.cursor=0; 1
    })
}
#[unsafe(no_mangle)]
pub extern "C" fn cc_retry(start:u32,end:u32,seed:u32) -> u32 {
    ENGINE.with(|e| {
        let mut e=e.borrow_mut();
        let Some(r)=e.replay.clone() else{return 0};
        let segment=if start<end {r.retry_segment(start as usize,end as usize)}else{None};
        let next=segment.unwrap_or_else(||Session::new(r.retry_round(),e.stance,Difficulty::ALL[e.difficulty],seed as u64));
        if e.suspended.is_none(){e.suspended=e.session.take();}
        e.session=Some(next);e.replay=None;e.ghost=None;e.cursor=0;1
    })
}
#[unsafe(no_mangle)]
pub extern "C" fn cc_back() {
    ENGINE.with(|e| {let mut e=e.borrow_mut(); if e.replay.take().is_none(){if let Some(s)=e.suspended.take(){e.session=Some(s);}} e.ghost=None;e.cursor=0;});
}
#[unsafe(no_mangle)]
pub extern "C" fn cc_state() -> u32 {
    ENGINE.with(|e| {
        let e=e.borrow();
        let mut v=if let Some(r)=&e.replay {
            let ghost=e.ghost.as_ref().and_then(|g|r.aligned_tick(g,e.cursor).and_then(|i|g.frames.get(i).copied())).map(frame);
            json!({"kind":"replay","frame":frame(r.frames[e.cursor]),"ghost":ghost,"cursor":e.cursor,"max":r.frames.len()-1,
                "cue":r.cue,"clean":r.clean,"events":r.timeline_ticks(),"inputs":r.inputs(),"suspended":e.suspended.is_some()})
        } else if let Some(s)=&e.session {
            let a=s.stats; let (done,goal,description)=s.goal();
            let errors=Pattern::ALL.map(|p|{let t=s.timing_errors(p);json!({"name":p.attack_name(),"early":t.early,"late":t.late,"range":t.range})});
            json!({"kind":"session","frame":frame(s.frame()),"cue":s.cue(),"elapsed":s.elapsed,"limit":s.limit(),
            "finished":s.finished,"target":s.target().name(),"adjustment":s.adjustment().cue(),
            "score":a.score,"streak":a.streak,"bestStreak":a.best_streak,"defenses":a.defenses,"counters":a.counters,"footwork":a.footwork,"recovery":a.recovery,
            "early":a.early,"late":a.late,"done":done,"goal":goal,"description":description,"medal":s.medal(),
            "last":s.last.is_some(),"missed":s.missed.is_some(),"errors":errors,"suspended":e.suspended.is_some()})
        } else {
            let f=sim::lesson_frame(e.stance,e.lesson,e.cursor as u32).expect("validated lesson");
            let cue=if let Some(m)=MOVES.get(e.lesson){m.cue()}else{DRILL_NAMES[e.lesson-MOVES.len()]};
            json!({"kind":"lesson","frame":frame(f),"cursor":e.cursor,"max":LESSON_TICKS-1,"cue":cue})
        };
        v["hz"]=json!(sim::HZ);output(v)
    })
}
