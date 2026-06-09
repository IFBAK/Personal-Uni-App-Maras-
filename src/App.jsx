import { useState, useEffect, useCallback, useMemo } from "react";

// ─────────────────────────────────────────────
// CONSTANTS & HELPERS
// ─────────────────────────────────────────────
const SK = "maras_app_v1";
const DAYS_SHORT = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const DAYS_FULL  = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const MONTHS     = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const ITEM_TYPES = ["Quiz","Assignment","Lab","Lab Final","Midterm","Final Exam","Submission","Project","Presentation","Other"];
const ROUTINE_TYPES = ["Lecture","Lab","Tutorial","Section","Exam","Office Hours"];
const COURSE_COLORS = [
  {color:"#4a9eff",bg:"rgba(74,158,255,0.14)",txt:"#82bfff"},
  {color:"#e06ba0",bg:"rgba(224,107,160,0.14)",txt:"#f09ec3"},
  {color:"#2dcb8a",bg:"rgba(45,203,138,0.14)",txt:"#6dddb0"},
  {color:"#f0a432",bg:"rgba(240,164,50,0.14)",txt:"#f4c06a"},
  {color:"#a78bfa",bg:"rgba(167,139,250,0.14)",txt:"#c4b5fd"},
  {color:"#fb7185",bg:"rgba(251,113,133,0.14)",txt:"#fda4af"},
  {color:"#34d399",bg:"rgba(52,211,153,0.14)",txt:"#6ee7b7"},
  {color:"#f472b6",bg:"rgba(244,114,182,0.14)",txt:"#f9a8d4"},
];

function mkid() { return Math.random().toString(36).slice(2,10); }
function getToday() { return new Date().toISOString().slice(0,10); }
function fmtDate(d) {
  if (!d) return "";
  const [y,m,day] = d.split("-").map(Number);
  const dt = new Date(y,m-1,day);
  return `${DAYS_SHORT[dt.getDay()]}, ${MONTHS[m-1].slice(0,3)} ${day}`;
}
function daysUntil(d) {
  const today = new Date(); today.setHours(0,0,0,0);
  const target = new Date(d+"T00:00:00");
  return Math.ceil((target-today)/86400000);
}
function colorForCourse(courses, code) {
  return courses[code] || {color:"#8b91a8",bg:"rgba(139,145,168,0.14)",txt:"#aeb4cc"};
}
function lighten(hex) {
  const r=Math.min(255,parseInt(hex.slice(1,3),16)+80);
  const g=Math.min(255,parseInt(hex.slice(3,5),16)+80);
  const b=Math.min(255,parseInt(hex.slice(5,7),16)+80);
  return `rgb(${r},${g},${b})`;
}
function hexToRgba(hex,a){
  const r=parseInt(hex.slice(1,3),16);
  const g=parseInt(hex.slice(3,5),16);
  const b=parseInt(hex.slice(5,7),16);
  return `rgba(${r},${g},${b},${a})`;
}

// ─── Default data ────
const DEFAULT_PROFILE = {
  name:"Your Name", university:"Your University", department:"CSE",
  currentSemester:"Spring 2026", currentCredits:15,
  studentId:"", bio:"Welcome to my academic planner!", avatar:"🐇",
};
const DEFAULT_COURSES = {
  "CSE 370":{color:"#4a9eff",bg:"rgba(74,158,255,0.14)",txt:"#82bfff",fullName:"Database Systems",faculty:"Dr. Ahmed",section:"01",credits:3,links:[],files:[]},
  "CSE 422":{color:"#e06ba0",bg:"rgba(224,107,160,0.14)",txt:"#f09ec3",fullName:"Machine Learning",faculty:"Dr. Rahman",section:"02",credits:3,links:[],files:[]},
  "CSE 251":{color:"#2dcb8a",bg:"rgba(45,203,138,0.14)",txt:"#6dddb0",fullName:"Electronics",faculty:"Dr. Islam",section:"01",credits:3,links:[],files:[]},
  "MAT 215":{color:"#f0a432",bg:"rgba(240,164,50,0.14)",txt:"#f4c06a",fullName:"Calculus III",faculty:"Dr. Hasan",section:"03",credits:3,links:[],files:[]},
};
const DEFAULT_ITEMS = [
  {id:"i1",date:"2026-06-15",course:"CSE 422",type:"Assignment",desc:"Assignment 03 — Ethical AI on Turnitin",time:"11:59 PM"},
  {id:"i2",date:"2026-06-18",course:"CSE 422",type:"Quiz",desc:"Quiz 02 on slides 8–9",time:""},
  {id:"i3",date:"2026-06-20",course:"CSE 370",type:"Lab",desc:"Database upload + 2 features",time:""},
  {id:"i4",date:"2026-06-22",course:"CSE 370",type:"Quiz",desc:"Theory Quiz 02 on Lecture 6",time:""},
  {id:"i5",date:"2026-06-25",course:"CSE 251",type:"Quiz",desc:"Quiz 03 on MOSFET",time:""},
  {id:"i6",date:"2026-07-01",course:"CSE 251",type:"Lab Final",desc:"Lab final Exp 04–06",time:""},
  {id:"i7",date:"2026-07-10",course:"CSE 370",type:"Final Exam",desc:"Final exam",time:"4:30 PM"},
  {id:"i8",date:"2026-07-12",course:"MAT 215",type:"Final Exam",desc:"Final exam",time:"8:30 AM"},
];
const DEFAULT_TBA = [
  {id:"t1",course:"CSE 370",desc:"Assignment 02"},
  {id:"t2",course:"CSE 251",desc:"Assignment 02"},
  {id:"t3",course:"MAT 215",desc:"Quiz 03"},
];
const DEFAULT_ROUTINE = [
  {id:"r1",course:"CSE 370",type:"Lecture",day:"Sunday",startTime:"08:00",endTime:"09:30",room:"3B01",section:"01"},
  {id:"r2",course:"CSE 422",type:"Lecture",day:"Sunday",startTime:"10:00",endTime:"11:30",room:"3B02",section:"02"},
  {id:"r3",course:"CSE 251",type:"Lecture",day:"Monday",startTime:"08:00",endTime:"09:30",room:"2B01",section:"01"},
  {id:"r4",course:"MAT 215",type:"Lecture",day:"Monday",startTime:"11:00",endTime:"12:30",room:"1B04",section:"03"},
  {id:"r5",course:"CSE 370",type:"Lab",day:"Tuesday",startTime:"09:00",endTime:"12:00",room:"LAB-01",section:"01"},
  {id:"r6",course:"CSE 422",type:"Lab",day:"Wednesday",startTime:"14:00",endTime:"17:00",room:"LAB-02",section:"02"},
  {id:"r7",course:"CSE 251",type:"Lab",day:"Thursday",startTime:"09:00",endTime:"12:00",room:"LAB-03",section:"01"},
  {id:"r8",course:"CSE 370",type:"Lecture",day:"Thursday",startTime:"13:00",endTime:"14:30",room:"3B01",section:"01"},
];

function loadState() {
  try {
    const raw = localStorage.getItem(SK);
    if (raw) {
      const s = JSON.parse(raw);
      return {
        profile:  s.profile  || JSON.parse(JSON.stringify(DEFAULT_PROFILE)),
        courses:  s.courses  || JSON.parse(JSON.stringify(DEFAULT_COURSES)),
        items:    s.items    || JSON.parse(JSON.stringify(DEFAULT_ITEMS)),
        tbaItems: s.tbaItems || JSON.parse(JSON.stringify(DEFAULT_TBA)),
        routine:  s.routine  || JSON.parse(JSON.stringify(DEFAULT_ROUTINE)),
        doneSet:  new Set(s.doneArr || []),
      };
    }
  } catch(e) {}
  return {
    profile: JSON.parse(JSON.stringify(DEFAULT_PROFILE)),
    courses: JSON.parse(JSON.stringify(DEFAULT_COURSES)),
    items:   JSON.parse(JSON.stringify(DEFAULT_ITEMS)),
    tbaItems:JSON.parse(JSON.stringify(DEFAULT_TBA)),
    routine: JSON.parse(JSON.stringify(DEFAULT_ROUTINE)),
    doneSet: new Set(),
  };
}

// ─────────────────────────────────────────────
// ROOT APP
// ─────────────────────────────────────────────
export default function App() {
  const init = loadState();
  const [profile,   setProfile]   = useState(init.profile);
  const [courses,   setCourses]   = useState(init.courses);
  const [items,     setItems]     = useState(init.items);
  const [tbaItems,  setTbaItems]  = useState(init.tbaItems);
  const [routine,   setRoutine]   = useState(init.routine);
  const [doneSet,   setDoneSet]   = useState(init.doneSet);
  const [page,      setPage]      = useState("deadlines");
  const [toast,     setToast]     = useState(null);
  const [toastOk,   setToastOk]   = useState(false);

  // persist
  useEffect(() => {
    try {
      localStorage.setItem(SK, JSON.stringify({
        profile, courses, items, tbaItems, routine,
        doneArr: [...doneSet],
      }));
    } catch(e) {}
  }, [profile, courses, items, tbaItems, routine, doneSet]);

  const showToast = useCallback((msg, ok=false) => {
    setToast(msg); setToastOk(ok);
    setTimeout(() => setToast(null), 2800);
  }, []);

  const ctx = {
    profile, setProfile, courses, setCourses,
    items, setItems, tbaItems, setTbaItems,
    routine, setRoutine, doneSet, setDoneSet,
    showToast,
  };

  const navItems = [
    {id:"deadlines",icon:"📋",label:"Deadlines"},
    {id:"schedule",icon:"📅",label:"Schedule"},
    {id:"calendar",icon:"🗓️",label:"Calendar"},
    {id:"courses",icon:"📚",label:"Courses"},
    {id:"profile",icon:"👤",label:"Profile"},
  ];

  const today = new Date();
  const todayStr = `${DAYS_SHORT[today.getDay()]}, ${MONTHS[today.getMonth()].slice(0,3)} ${today.getDate()}`;

  return (
    <div style={{background:"#0f1117",minHeight:"100vh",color:"#e8eaf0",fontFamily:"'DM Sans',system-ui,sans-serif",fontSize:15,display:"flex",flexDirection:"column"}}>
      {/* Top bar */}
      <header style={{background:"#161b27",borderBottom:"1px solid rgba(255,255,255,0.07)",padding:"0 1.25rem",display:"flex",alignItems:"center",gap:12,height:56,position:"sticky",top:0,zIndex:100,flexShrink:0}}>
        <div style={{width:34,height:34,borderRadius:"50%",background:"rgba(212,168,75,0.15)",border:"2px solid rgba(212,168,75,0.4)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,flexShrink:0}}>{profile.avatar||"🐇"}</div>
        <div style={{flex:1,minWidth:0}}>
          <div style={{fontSize:14,fontWeight:600,color:"#e8eaf0",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{profile.name}</div>
          <div style={{fontSize:11,color:"#555d73",fontFamily:"'DM Mono',monospace"}}>{profile.currentSemester} · {profile.currentCredits} cr</div>
        </div>
        <div style={{fontSize:11,fontFamily:"'DM Mono',monospace",background:"rgba(74,158,255,0.1)",color:"#82bfff",padding:"3px 10px",borderRadius:20,border:"1px solid rgba(74,158,255,0.2)",whiteSpace:"nowrap",flexShrink:0}}>{todayStr}</div>
      </header>

      {/* Page */}
      <main style={{flex:1,overflowY:"auto"}}>
        {page==="deadlines" && <DeadlinesPage ctx={ctx} />}
        {page==="schedule"  && <SchedulePage  ctx={ctx} />}
        {page==="calendar"  && <CalendarPage  ctx={ctx} />}
        {page==="courses"   && <CoursesPage   ctx={ctx} />}
        {page==="profile"   && <ProfilePage   ctx={ctx} />}
      </main>

      {/* Bottom nav */}
      <nav style={{background:"#161b27",borderTop:"1px solid rgba(255,255,255,0.07)",display:"flex",flexShrink:0,position:"sticky",bottom:0,zIndex:100}}>
        {navItems.map(n => (
          <button key={n.id} onClick={()=>setPage(n.id)} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:3,padding:"8px 4px",background:"transparent",border:"none",cursor:"pointer",color:page===n.id?"#d4a84b":"#555d73",transition:"color .15s"}}>
            <span style={{fontSize:18}}>{n.icon}</span>
            <span style={{fontSize:10,fontWeight:500,letterSpacing:".03em"}}>{n.label}</span>
          </button>
        ))}
      </nav>

      {/* Toast */}
      {toast && (
        <div style={{position:"fixed",bottom:80,left:"50%",transform:"translateX(-50%)",background:toastOk?"rgba(45,203,138,0.18)":"rgba(255,255,255,0.08)",border:`1px solid ${toastOk?"rgba(45,203,138,0.35)":"rgba(255,255,255,0.15)"}`,color:toastOk?"#6dddb0":"#e8eaf0",padding:"8px 20px",borderRadius:20,fontSize:13,whiteSpace:"nowrap",zIndex:9999,backdropFilter:"blur(6px)",pointerEvents:"none"}}>{toast}</div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// DEADLINES PAGE
// ─────────────────────────────────────────────
function DeadlinesPage({ctx}) {
  const {courses,items,setItems,tbaItems,setTbaItems,doneSet,setDoneSet,showToast} = ctx;
  const [tab, setTab] = useState("timeline");
  const [filter, setFilter] = useState("all");
  const [showAddItem, setShowAddItem] = useState(false);
  const [showAddCourse, setShowAddCourse] = useState(false);
  const [addItemCourse, setAddItemCourse] = useState(null);
  const today = getToday();

  const courseKeys = Object.keys(courses);
  const filtered = filter==="all" ? items : items.filter(i=>i.course===filter);
  const sorted = [...filtered].sort((a,b)=>a.date>b.date?1:-1);

  // Stats
  const total = items.length;
  const done  = items.filter(i=>doneSet.has(i.id)).length;
  const todayItems = items.filter(i=>i.date===today && !doneSet.has(i.id));
  const upcoming = items.filter(i=>i.date>today && !doneSet.has(i.id)).length;
  const overdue  = items.filter(i=>i.date<today && !doneSet.has(i.id)).length;

  // Group by date
  const dateGroups = useMemo(() => {
    const groups = {};
    sorted.forEach(item => {
      if (!groups[item.date]) groups[item.date] = [];
      groups[item.date].push(item);
    });
    return groups;
  }, [sorted]);

  const toggleDone = (id) => {
    const nd = new Set(doneSet);
    if (nd.has(id)) { nd.delete(id); showToast("Marked as pending."); }
    else { nd.add(id); showToast("✓ Marked as done!", true); }
    setDoneSet(nd);
  };
  const deleteItem = (id) => {
    if (!confirm("Remove this item?")) return;
    setItems(prev=>prev.filter(i=>i.id!==id));
    showToast("Item removed.");
  };
  const deleteTBA = (id) => {
    setTbaItems(prev=>prev.filter(t=>t.id!==id));
    showToast("TBA item removed.");
  };
  const setTBADate = (id, date) => {
    if (!date) return;
    const tba = tbaItems.find(t=>t.id===id);
    if (!tba) return;
    setItems(prev=>[...prev,{id:mkid(),date,course:tba.course,type:"Assignment",desc:tba.desc,time:""}].sort((a,b)=>a.date>b.date?1:-1));
    setTbaItems(prev=>prev.filter(t=>t.id!==id));
    showToast("Date set!", true);
  };

  const urgencyTag = (item) => {
    if (doneSet.has(item.id)) return {label:"Done",cls:{background:"rgba(45,203,138,.1)",color:"#6dddb0",border:"1px solid rgba(45,203,138,.3)"}};
    const d = daysUntil(item.date);
    if (d < 0) return {label:"Overdue",cls:{background:"rgba(255,80,80,.08)",color:"#ff7070",border:"1px solid rgba(255,80,80,.2)"}};
    if (d === 0) return {label:"Today",cls:{background:"rgba(224,107,160,.15)",color:"#f09ec3",border:"1px solid rgba(224,107,160,.25)"}};
    if (d <= 2) return {label:`${d}d`,cls:{background:"rgba(255,100,80,.1)",color:"#ff8070",border:"1px solid rgba(255,100,80,.2)"}};
    if (d <= 7) return {label:`${d}d`,cls:{background:"rgba(240,164,50,.1)",color:"#f4c06a",border:"1px solid rgba(240,164,50,.2)"}};
    return {label:`${d}d`,cls:{background:"rgba(45,203,138,.08)",color:"#6dddb0",border:"1px solid rgba(45,203,138,.18)"}};
  };

  return (
    <div style={{maxWidth:860,margin:"0 auto",padding:"1.5rem 1rem"}}>
      {/* Stats */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:8,marginBottom:"1.5rem"}}>
        {[
          {label:"Total",val:total,color:"#e8eaf0"},
          {label:"Done",val:done,color:"#6dddb0"},
          {label:"Today",val:todayItems.length,color:"#f09ec3"},
          {label:"Upcoming",val:upcoming,color:"#82bfff"},
          {label:"Overdue",val:overdue,color:"#ff8070"},
        ].map(s=>(
          <div key={s.label} style={{background:"#161b27",border:"1px solid rgba(255,255,255,0.07)",borderRadius:12,padding:"10px 12px"}}>
            <div style={{fontSize:10,color:"#555d73",textTransform:"uppercase",letterSpacing:".07em",marginBottom:4,fontFamily:"'DM Mono',monospace"}}>{s.label}</div>
            <div style={{fontSize:24,fontWeight:600,color:s.color}}>{s.val}</div>
          </div>
        ))}
      </div>

      {/* Controls */}
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:8,marginBottom:"1.25rem"}}>
        <div style={{display:"flex",gap:4}}>
          {["timeline","by course"].map(t=>(
            <button key={t} onClick={()=>setTab(t)} style={{padding:"6px 14px",fontSize:12,fontWeight:500,borderRadius:8,border:"1px solid",borderColor:tab===t?"rgba(255,255,255,0.13)":"rgba(255,255,255,0.07)",background:tab===t?"#1e2536":"transparent",color:tab===t?"#e8eaf0":"#8b91a8",cursor:"pointer",textTransform:"capitalize",fontFamily:"'DM Sans',sans-serif"}}>{t}</button>
          ))}
        </div>
        <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
          <button onClick={()=>{setAddItemCourse(null);setShowAddItem(true);}} style={btnAccent}>+ Add Deadline</button>
          <button onClick={()=>setShowAddCourse(true)} style={btnGhost}>+ Course</button>
        </div>
      </div>

      {/* Course filters */}
      <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:"1.25rem"}}>
        {["all",...courseKeys].map(c=>{
          const cc = c==="all" ? null : colorForCourse(courses,c);
          const isActive = filter===c;
          return (
            <button key={c} onClick={()=>setFilter(c)} style={{padding:"4px 12px",fontSize:11,fontWeight:500,borderRadius:20,border:"1px solid",borderColor:isActive?(cc?cc.color:"rgba(255,255,255,0.25)"):"rgba(255,255,255,0.1)",background:isActive?(cc?cc.bg:"rgba(255,255,255,0.07)"):"transparent",color:isActive?(cc?cc.txt:"#e8eaf0"):"#8b91a8",cursor:"pointer",fontFamily:"'DM Sans',sans-serif",transition:"all .15s"}}>{c==="all"?"All":c}</button>
          );
        })}
      </div>

      {/* Timeline view */}
      {tab==="timeline" && (
        <div>
          {Object.entries(dateGroups).map(([date,grpItems])=>{
            const isToday = date===today;
            const isPast  = date<today;
            return (
              <div key={date} style={{marginBottom:"1.25rem"}}>
                <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:8}}>
                  <span style={{fontSize:11,fontWeight:500,fontFamily:"'DM Mono',monospace",color:isToday?"#82bfff":"#555d73",whiteSpace:"nowrap"}}>{isToday?"TODAY — ":""}{fmtDate(date)}</span>
                  <div style={{flex:1,height:1,background:"rgba(255,255,255,0.06)"}}/>
                </div>
                {grpItems.map(item=>{
                  const cc = colorForCourse(courses,item.course);
                  const urg = urgencyTag(item);
                  const isDone = doneSet.has(item.id);
                  return (
                    <div key={item.id} style={{background:"#161b27",border:`1px solid ${isDone?"rgba(45,203,138,0.12)":"rgba(255,255,255,0.07)"}`,borderRadius:12,padding:"10px 14px",marginBottom:6,display:"flex",alignItems:"flex-start",gap:10,opacity:isPast&&!isDone?0.45:1,transition:"all .15s"}}>
                      <div style={{width:8,height:8,borderRadius:"50%",background:cc.color,flexShrink:0,marginTop:7}}/>
                      <div style={{flex:1,minWidth:0}}>
                        <div style={{display:"flex",alignItems:"center",gap:6,flexWrap:"wrap",marginBottom:3}}>
                          <span style={{fontSize:10,fontWeight:600,padding:"2px 8px",borderRadius:6,background:cc.bg,color:cc.txt}}>{item.course}</span>
                          <span style={{fontSize:10,color:"#555d73",fontFamily:"'DM Mono',monospace"}}>{item.type}</span>
                        </div>
                        <div style={{fontSize:13,color:isDone?"#555d73":"#e8eaf0",textDecoration:isDone?"line-through":"none",lineHeight:1.4}}>{item.desc}</div>
                        {item.time && <div style={{fontSize:11,color:"#555d73",marginTop:2,fontFamily:"'DM Mono',monospace"}}>{item.time}</div>}
                      </div>
                      <div style={{display:"flex",alignItems:"center",gap:5,flexShrink:0}}>
                        <span style={{fontSize:10,fontWeight:600,padding:"3px 9px",borderRadius:8,fontFamily:"'DM Mono',monospace",...urg.cls}}>{urg.label}</span>
                        <button onClick={()=>toggleDone(item.id)} style={{fontSize:10,padding:"3px 8px",borderRadius:6,border:`1px solid ${isDone?"rgba(45,203,138,0.5)":"rgba(45,203,138,0.2)"}`,background:"transparent",color:isDone?"#6dddb0":"rgba(45,203,138,0.4)",cursor:"pointer",fontFamily:"'DM Mono',monospace"}}>{isDone?"↩":"✓"}</button>
                        <button onClick={()=>deleteItem(item.id)} style={{fontSize:10,padding:"3px 7px",borderRadius:6,border:"1px solid rgba(255,80,80,0.15)",background:"transparent",color:"rgba(255,100,100,0.4)",cursor:"pointer",fontFamily:"'DM Mono',monospace"}}>✕</button>
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })}
          {sorted.length===0 && <EmptyState icon="📋" msg="No deadlines yet. Add one above." />}

          {/* TBA */}
          {tbaItems.filter(t=>filter==="all"||t.course===filter).length>0 && (
            <div style={{marginTop:"1.5rem"}}>
              <div style={{fontSize:10,fontWeight:600,color:"#555d73",textTransform:"uppercase",letterSpacing:".1em",fontFamily:"'DM Mono',monospace",marginBottom:10,display:"flex",alignItems:"center",gap:8}}>Date TBA<div style={{flex:1,height:1,background:"rgba(255,255,255,0.06)"}}/></div>
              {tbaItems.filter(t=>filter==="all"||t.course===filter).map(tba=>{
                const cc = colorForCourse(courses,tba.course);
                return (
                  <TBAItem key={tba.id} tba={tba} cc={cc} onSet={setTBADate} onDel={deleteTBA} />
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* By course view */}
      {tab==="by course" && (
        <div>
          {courseKeys.filter(c=>filter==="all"||c===filter).map(c=>{
            const cc = colorForCourse(courses,c);
            const cItems = [...items.filter(i=>i.course===c)].sort((a,b)=>a.date>b.date?1:-1);
            return (
              <div key={c} style={{background:"#161b27",border:"1px solid rgba(255,255,255,0.07)",borderRadius:12,overflow:"hidden",marginBottom:12}}>
                <div style={{display:"flex",alignItems:"center",gap:8,padding:"10px 14px",borderBottom:"1px solid rgba(255,255,255,0.07)",background:"#1e2536"}}>
                  <div style={{width:10,height:10,borderRadius:"50%",background:cc.color}}/>
                  <span style={{fontSize:13,fontWeight:600,color:"#e8eaf0"}}>{c}</span>
                  <span style={{fontSize:11,color:"#555d73",fontFamily:"'DM Mono',monospace"}}>{courses[c]?.fullName}</span>
                  <span style={{marginLeft:"auto",fontSize:11,color:"#555d73",fontFamily:"'DM Mono',monospace"}}>{cItems.length} items</span>
                  <button onClick={()=>{setAddItemCourse(c);setShowAddItem(true);}} style={{fontSize:11,padding:"3px 10px",borderRadius:6,border:"1px dashed rgba(255,255,255,0.12)",background:"transparent",color:"#8b91a8",cursor:"pointer",marginLeft:6}}>+ Add</button>
                </div>
                <div style={{padding:10,display:"flex",flexDirection:"column",gap:5}}>
                  {cItems.length===0 && <div style={{fontSize:12,color:"#555d73",padding:"6px 4px"}}>No items yet</div>}
                  {cItems.map(item=>{
                    const isPast = item.date<today;
                    const isDone = doneSet.has(item.id);
                    const urg = urgencyTag(item);
                    return (
                      <div key={item.id} style={{display:"flex",alignItems:"flex-start",gap:10,padding:"8px 10px",borderRadius:8,background:"#161b27",border:"1px solid rgba(255,255,255,0.06)",opacity:isPast&&!isDone?0.45:1}}>
                        <span style={{fontSize:11,fontFamily:"'DM Mono',monospace",color:"#555d73",minWidth:82,paddingTop:1,whiteSpace:"nowrap"}}>{fmtDate(item.date)}</span>
                        <span style={{fontSize:12,color:isDone?"#555d73":"#e8eaf0",flex:1,textDecoration:isDone?"line-through":"none",lineHeight:1.4}}>{item.desc}</span>
                        <span style={{fontSize:9,fontWeight:600,padding:"2px 7px",borderRadius:6,fontFamily:"'DM Mono',monospace",flexShrink:0,...urg.cls}}>{urg.label}</span>
                        <button onClick={()=>toggleDone(item.id)} style={{fontSize:9,padding:"2px 7px",borderRadius:5,border:`1px solid ${isDone?"rgba(45,203,138,0.5)":"rgba(45,203,138,0.2)"}`,background:"transparent",color:isDone?"#6dddb0":"rgba(45,203,138,0.4)",cursor:"pointer",flexShrink:0,fontFamily:"'DM Mono',monospace"}}>{isDone?"↩":"✓"}</button>
                        <button onClick={()=>deleteItem(item.id)} style={{fontSize:9,padding:"2px 6px",borderRadius:5,border:"1px solid rgba(255,80,80,0.15)",background:"transparent",color:"rgba(255,100,100,0.4)",cursor:"pointer",flexShrink:0}}>✕</button>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modals */}
      {showAddItem && <AddItemModal ctx={ctx} defaultCourse={addItemCourse} onClose={()=>setShowAddItem(false)} />}
      {showAddCourse && <AddCourseModal ctx={ctx} onClose={()=>setShowAddCourse(false)} />}
    </div>
  );
}

function TBAItem({tba,cc,onSet,onDel}) {
  const [editing, setEditing] = useState(false);
  const [date,    setDate]    = useState("");
  return (
    <div style={{background:"#161b27",border:"1px dashed rgba(255,255,255,0.1)",borderRadius:12,padding:"10px 14px",marginBottom:6,display:"flex",alignItems:"center",gap:10}}>
      <div style={{width:8,height:8,borderRadius:"50%",background:cc.color,flexShrink:0}}/>
      <div style={{flex:1}}>
        <span style={{fontSize:10,fontWeight:600,padding:"2px 8px",borderRadius:6,background:cc.bg,color:cc.txt,marginRight:6}}>{tba.course}</span>
        <span style={{fontSize:13,color:"#8b91a8"}}>{tba.desc}</span>
      </div>
      {editing ? (
        <div style={{display:"flex",gap:5,alignItems:"center"}}>
          <input type="date" value={date} onChange={e=>setDate(e.target.value)} style={inputSm} />
          <button onClick={()=>{onSet(tba.id,date);setEditing(false);}} style={{fontSize:11,padding:"4px 10px",borderRadius:6,border:"1px solid rgba(74,158,255,0.3)",background:"rgba(74,158,255,0.1)",color:"#82bfff",cursor:"pointer"}}>Save</button>
          <button onClick={()=>setEditing(false)} style={{fontSize:11,padding:"4px 8px",borderRadius:6,border:"1px solid rgba(255,255,255,0.1)",background:"transparent",color:"#8b91a8",cursor:"pointer"}}>✕</button>
        </div>
      ) : (
        <div style={{display:"flex",gap:5}}>
          <button onClick={()=>setEditing(true)} style={{fontSize:11,padding:"4px 10px",borderRadius:6,border:"1px solid rgba(255,255,255,0.1)",background:"transparent",color:"#8b91a8",cursor:"pointer"}}>Set date</button>
          <button onClick={()=>onDel(tba.id)} style={{fontSize:11,padding:"4px 7px",borderRadius:6,border:"1px solid rgba(255,80,80,0.15)",background:"transparent",color:"rgba(255,100,100,0.4)",cursor:"pointer"}}>✕</button>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// SCHEDULE PAGE
// ─────────────────────────────────────────────
function SchedulePage({ctx}) {
  const {courses,routine,setRoutine,showToast} = ctx;
  const [view, setView] = useState("week");
  const [showAdd, setShowAdd] = useState(false);
  const [editItem, setEditItem] = useState(null);

  const workDays = ["Sunday","Monday","Tuesday","Wednesday","Thursday"];
  const timeSlots = [];
  for(let h=7;h<=20;h++) timeSlots.push(`${String(h).padStart(2,"0")}:00`);

  const deleteRoutineItem = (id) => {
    if(!confirm("Remove this class?")) return;
    setRoutine(prev=>prev.filter(r=>r.id!==id));
    showToast("Removed.");
  };

  const today = DAYS_FULL[new Date().getDay()];

  const typeColors = {
    "Lecture":  {bg:"rgba(74,158,255,0.18)",border:"rgba(74,158,255,0.4)",text:"#82bfff"},
    "Lab":      {bg:"rgba(45,203,138,0.18)",border:"rgba(45,203,138,0.4)",text:"#6dddb0"},
    "Tutorial": {bg:"rgba(167,139,250,0.18)",border:"rgba(167,139,250,0.4)",text:"#c4b5fd"},
    "Section":  {bg:"rgba(240,164,50,0.18)",border:"rgba(240,164,50,0.4)",text:"#f4c06a"},
    "Exam":     {bg:"rgba(251,113,133,0.18)",border:"rgba(251,113,133,0.4)",text:"#fda4af"},
    "Office Hours":{bg:"rgba(45,203,138,0.12)",border:"rgba(45,203,138,0.3)",text:"#6dddb0"},
  };

  function timeToMinutes(t) {
    const [h,m] = t.split(":").map(Number);
    return h*60+m;
  }

  return (
    <div style={{maxWidth:900,margin:"0 auto",padding:"1.25rem 1rem"}}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:"1.25rem",flexWrap:"wrap",gap:8}}>
        <div style={{display:"flex",gap:4}}>
          {["week","list"].map(v=>(
            <button key={v} onClick={()=>setView(v)} style={{padding:"6px 14px",fontSize:12,borderRadius:8,border:"1px solid",borderColor:view===v?"rgba(255,255,255,0.13)":"rgba(255,255,255,0.07)",background:view===v?"#1e2536":"transparent",color:view===v?"#e8eaf0":"#8b91a8",cursor:"pointer",textTransform:"capitalize",fontFamily:"'DM Sans',sans-serif"}}>{v}</button>
          ))}
        </div>
        <button onClick={()=>{setEditItem(null);setShowAdd(true);}} style={btnAccent}>+ Add Class</button>
      </div>

      {/* Week view */}
      {view==="week" && (
        <div style={{overflowX:"auto"}}>
          <div style={{minWidth:600}}>
            {/* Day headers */}
            <div style={{display:"grid",gridTemplateColumns:`60px repeat(${workDays.length},1fr)`,gap:2,marginBottom:4}}>
              <div/>
              {workDays.map(d=>(
                <div key={d} style={{textAlign:"center",fontSize:11,fontWeight:600,color:d===today?"#82bfff":"#555d73",padding:"4px 0",background:d===today?"rgba(74,158,255,0.08)":"transparent",borderRadius:6}}>
                  {d.slice(0,3).toUpperCase()}
                </div>
              ))}
            </div>
            {/* Time grid */}
            <div style={{display:"grid",gridTemplateColumns:`60px repeat(${workDays.length},1fr)`,gap:2}}>
              {/* Time labels */}
              <div style={{display:"flex",flexDirection:"column"}}>
                {timeSlots.map((t,i)=>(
                  <div key={t} style={{height:40,display:"flex",alignItems:"flex-start",justifyContent:"flex-end",paddingRight:8,paddingTop:2}}>
                    <span style={{fontSize:10,color:"#555d73",fontFamily:"'DM Mono',monospace"}}>{t}</span>
                  </div>
                ))}
              </div>
              {/* Day columns */}
              {workDays.map(day=>{
                const dayItems = routine.filter(r=>r.day===day);
                return (
                  <div key={day} style={{position:"relative",height:40*timeSlots.length,background:day===today?"rgba(74,158,255,0.03)":"transparent",borderRadius:6,borderLeft:"1px solid rgba(255,255,255,0.04)"}}>
                    {/* Hour lines */}
                    {timeSlots.map((t,i)=>(
                      <div key={t} style={{position:"absolute",top:i*40,left:0,right:0,borderTop:"1px solid rgba(255,255,255,0.04)"}}/>
                    ))}
                    {/* Class blocks */}
                    {dayItems.map(item=>{
                      const startMin = timeToMinutes(item.startTime);
                      const endMin   = timeToMinutes(item.endTime);
                      const topOffset = (startMin - 7*60) / 60 * 40;
                      const height    = (endMin - startMin) / 60 * 40;
                      const cc = colorForCourse(courses,item.course);
                      const tc = typeColors[item.type] || {bg:cc.bg,border:cc.color,text:cc.txt};
                      return (
                        <div key={item.id} onClick={()=>{setEditItem(item);setShowAdd(true);}} style={{position:"absolute",top:topOffset+1,left:2,right:2,height:height-2,background:tc.bg,border:`1px solid ${tc.border}`,borderRadius:6,padding:"3px 5px",cursor:"pointer",overflow:"hidden",zIndex:1}}>
                          <div style={{fontSize:9,fontWeight:700,color:tc.text,lineHeight:1.3,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{item.course}</div>
                          {height>24 && <div style={{fontSize:8,color:tc.text,opacity:.7,lineHeight:1.2}}>{item.type}{item.room?" · "+item.room:""}</div>}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* List view */}
      {view==="list" && (
        <div>
          {workDays.map(day=>{
            const dayItems = routine.filter(r=>r.day===day).sort((a,b)=>timeToMinutes(a.startTime)-timeToMinutes(b.startTime));
            return (
              <div key={day} style={{marginBottom:"1.25rem"}}>
                <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:8}}>
                  <span style={{fontSize:11,fontWeight:600,color:day===today?"#82bfff":"#555d73",fontFamily:"'DM Mono',monospace"}}>{day.toUpperCase()}</span>
                  <div style={{flex:1,height:1,background:"rgba(255,255,255,0.06)"}}/>
                </div>
                {dayItems.length===0 ? <div style={{fontSize:12,color:"#555d73",padding:"4px 0"}}>No classes</div> : dayItems.map(item=>{
                  const cc = colorForCourse(courses,item.course);
                  const tc = typeColors[item.type] || {};
                  return (
                    <div key={item.id} style={{background:"#161b27",border:"1px solid rgba(255,255,255,0.07)",borderRadius:10,padding:"10px 14px",marginBottom:6,display:"flex",alignItems:"center",gap:10}}>
                      <div style={{fontFamily:"'DM Mono',monospace",fontSize:11,color:"#555d73",minWidth:100}}>{item.startTime} – {item.endTime}</div>
                      <div style={{width:8,height:8,borderRadius:"50%",background:cc.color,flexShrink:0}}/>
                      <div style={{flex:1}}>
                        <span style={{fontSize:12,fontWeight:600,color:cc.txt}}>{item.course}</span>
                        <span style={{fontSize:11,color:"#8b91a8",marginLeft:6}}>{courses[item.course]?.fullName}</span>
                      </div>
                      <span style={{fontSize:10,padding:"2px 8px",borderRadius:6,background:tc.bg||cc.bg,color:tc.text||cc.txt,border:`1px solid ${tc.border||cc.color}`,opacity:.9}}>{item.type}</span>
                      {item.room && <span style={{fontSize:10,color:"#555d73",fontFamily:"'DM Mono',monospace"}}>{item.room}</span>}
                      <button onClick={()=>{setEditItem(item);setShowAdd(true);}} style={{fontSize:10,padding:"3px 8px",borderRadius:5,border:"1px solid rgba(255,255,255,0.1)",background:"transparent",color:"#8b91a8",cursor:"pointer"}}>Edit</button>
                      <button onClick={()=>deleteRoutineItem(item.id)} style={{fontSize:10,padding:"3px 7px",borderRadius:5,border:"1px solid rgba(255,80,80,0.15)",background:"transparent",color:"rgba(255,100,100,0.4)",cursor:"pointer"}}>✕</button>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}

      {showAdd && <RoutineModal ctx={ctx} editItem={editItem} onClose={()=>{setShowAdd(false);setEditItem(null);}} />}
    </div>
  );
}

// ─────────────────────────────────────────────
// CALENDAR PAGE
// ─────────────────────────────────────────────
function CalendarPage({ctx}) {
  const {courses,items,tbaItems,routine,doneSet} = ctx;
  const now = new Date();
  const [year,  setYear]  = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [sel,   setSel]   = useState(null);

  const today = getToday();

  function prevMonth() {
    if (month===0) { setYear(y=>y-1); setMonth(11); } else setMonth(m=>m-1);
  }
  function nextMonth() {
    if (month===11) { setYear(y=>y+1); setMonth(0); } else setMonth(m=>m+1);
  }

  const firstDay = new Date(year,month,1).getDay();
  const daysInMonth = new Date(year,month+1,0).getDate();

  function getItemsForDate(dateStr) {
    return items.filter(i=>i.date===dateStr);
  }

  function dotColors(dateStr) {
    const its = getItemsForDate(dateStr);
    return [...new Set(its.map(i=>colorForCourse(courses,i.course).color))].slice(0,3);
  }

  const selStr = sel ? `${year}-${String(month+1).padStart(2,"0")}-${String(sel).padStart(2,"0")}` : null;
  const selItems = selStr ? getItemsForDate(selStr) : [];

  // Upcoming this month
  const monthStart = `${year}-${String(month+1).padStart(2,"0")}-01`;
  const monthEnd   = `${year}-${String(month+1).padStart(2,"0")}-${String(daysInMonth).padStart(2,"0")}`;
  const monthItems = items.filter(i=>i.date>=monthStart&&i.date<=monthEnd&&!doneSet.has(i.id)).sort((a,b)=>a.date>b.date?1:-1);

  return (
    <div style={{maxWidth:860,margin:"0 auto",padding:"1.25rem 1rem"}}>
      {/* Header */}
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:"1.25rem"}}>
        <button onClick={prevMonth} style={navArrow}>‹</button>
        <div style={{fontSize:16,fontWeight:600,color:"#e8eaf0"}}>{MONTHS[month]} {year}</div>
        <button onClick={nextMonth} style={navArrow}>›</button>
      </div>

      {/* Calendar grid */}
      <div style={{background:"#161b27",border:"1px solid rgba(255,255,255,0.07)",borderRadius:14,overflow:"hidden",marginBottom:"1.5rem"}}>
        <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",borderBottom:"1px solid rgba(255,255,255,0.07)"}}>
          {["Su","Mo","Tu","We","Th","Fr","Sa"].map(d=>(
            <div key={d} style={{textAlign:"center",padding:"8px 4px",fontSize:10,fontWeight:600,color:"#555d73",fontFamily:"'DM Mono',monospace"}}>{d}</div>
          ))}
        </div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)"}}>
          {Array.from({length:firstDay}).map((_,i)=><div key={`e${i}`} style={{padding:"8px 4px",minHeight:52}}/>)}
          {Array.from({length:daysInMonth}).map((_,i)=>{
            const day = i+1;
            const dateStr = `${year}-${String(month+1).padStart(2,"0")}-${String(day).padStart(2,"0")}`;
            const isToday = dateStr===today;
            const isSel   = sel===day;
            const dots    = dotColors(dateStr);
            return (
              <div key={day} onClick={()=>setSel(sel===day?null:day)} style={{padding:"6px 4px",minHeight:52,cursor:"pointer",borderRadius:8,margin:2,background:isSel?"#1e2536":isToday?"rgba(74,158,255,0.08)":"transparent",border:isSel?"1px solid rgba(255,255,255,0.13)":isToday?"1px solid rgba(74,158,255,0.2)":"1px solid transparent",transition:"background .1s"}}>
                <div style={{textAlign:"center",fontSize:12,fontWeight:isToday?600:400,color:isToday?"#82bfff":isSel?"#e8eaf0":"#8b91a8",marginBottom:3}}>{day}</div>
                <div style={{display:"flex",justifyContent:"center",gap:2,flexWrap:"wrap"}}>
                  {dots.map((c,di)=><div key={di} style={{width:5,height:5,borderRadius:"50%",background:c}}/>)}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected day */}
      {sel && selStr && (
        <div style={{marginBottom:"1.5rem"}}>
          <div style={{fontSize:12,fontWeight:600,color:"#8b91a8",marginBottom:8,fontFamily:"'DM Mono',monospace"}}>{fmtDate(selStr).toUpperCase()}</div>
          {selItems.length===0 ? (
            <div style={{fontSize:13,color:"#555d73",padding:"12px 0"}}>Nothing scheduled for this day.</div>
          ) : selItems.map(item=>{
            const cc = colorForCourse(courses,item.course);
            const isDone = doneSet.has(item.id);
            return (
              <div key={item.id} style={{background:"#161b27",border:"1px solid rgba(255,255,255,0.07)",borderRadius:10,padding:"10px 14px",marginBottom:6,display:"flex",alignItems:"flex-start",gap:10,opacity:isDone?.45:1}}>
                <div style={{width:8,height:8,borderRadius:"50%",background:cc.color,flexShrink:0,marginTop:6}}/>
                <div style={{flex:1}}>
                  <div style={{display:"flex",gap:6,marginBottom:3,flexWrap:"wrap"}}>
                    <span style={{fontSize:10,fontWeight:600,padding:"2px 8px",borderRadius:6,background:cc.bg,color:cc.txt}}>{item.course}</span>
                    <span style={{fontSize:10,color:"#555d73",fontFamily:"'DM Mono',monospace"}}>{item.type}</span>
                  </div>
                  <div style={{fontSize:13,color:isDone?"#555d73":"#e8eaf0",textDecoration:isDone?"line-through":"none"}}>{item.desc}</div>
                  {item.time && <div style={{fontSize:11,color:"#555d73",fontFamily:"'DM Mono',monospace",marginTop:2}}>{item.time}</div>}
                </div>
                {isDone && <span style={{fontSize:10,padding:"2px 8px",borderRadius:6,background:"rgba(45,203,138,0.1)",color:"#6dddb0",border:"1px solid rgba(45,203,138,0.3)"}}>Done</span>}
              </div>
            );
          })}
          {/* Routine for that day */}
          {(() => {
            const dayName = DAYS_FULL[new Date(selStr+"T12:00:00").getDay()];
            const rItems = routine.filter(r=>r.day===dayName).sort((a,b)=>a.startTime>b.startTime?1:-1);
            if (!rItems.length) return null;
            return (
              <div style={{marginTop:8}}>
                <div style={{fontSize:10,color:"#555d73",marginBottom:6,fontFamily:"'DM Mono',monospace"}}>SCHEDULED CLASSES</div>
                {rItems.map(r=>{
                  const cc = colorForCourse(courses,r.course);
                  return (
                    <div key={r.id} style={{background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.06)",borderRadius:8,padding:"7px 12px",marginBottom:4,display:"flex",gap:10,alignItems:"center"}}>
                      <span style={{fontSize:10,color:"#555d73",fontFamily:"'DM Mono',monospace",minWidth:90}}>{r.startTime} – {r.endTime}</span>
                      <div style={{width:7,height:7,borderRadius:"50%",background:cc.color}}/>
                      <span style={{fontSize:12,color:cc.txt,fontWeight:500}}>{r.course}</span>
                      <span style={{fontSize:11,color:"#8b91a8"}}>{r.type}{r.room?" · "+r.room:""}</span>
                    </div>
                  );
                })}
              </div>
            );
          })()}
        </div>
      )}

      {/* Month summary */}
      <div>
        <div style={{fontSize:10,fontWeight:600,color:"#555d73",textTransform:"uppercase",letterSpacing:".1em",fontFamily:"'DM Mono',monospace",marginBottom:10,display:"flex",alignItems:"center",gap:8}}>This Month<div style={{flex:1,height:1,background:"rgba(255,255,255,0.06)"}}/></div>
        {monthItems.length===0 ? <div style={{fontSize:13,color:"#555d73"}}>All clear for {MONTHS[month]}!</div>
        : monthItems.map(item=>{
          const cc = colorForCourse(courses,item.course);
          const d = daysUntil(item.date);
          return (
            <div key={item.id} style={{background:"#161b27",border:"1px solid rgba(255,255,255,0.07)",borderRadius:10,padding:"9px 14px",marginBottom:5,display:"flex",alignItems:"center",gap:10}}>
              <span style={{fontSize:10,fontFamily:"'DM Mono',monospace",color:"#555d73",minWidth:72}}>{fmtDate(item.date).slice(0,6)}</span>
              <div style={{width:7,height:7,borderRadius:"50%",background:cc.color,flexShrink:0}}/>
              <span style={{fontSize:12,color:"#e8eaf0",flex:1}}>{item.desc}</span>
              <span style={{fontSize:10,padding:"2px 8px",borderRadius:6,fontFamily:"'DM Mono',monospace",background:cc.bg,color:cc.txt}}>{item.course}</span>
              {d>=0 && <span style={{fontSize:10,color:"#555d73",fontFamily:"'DM Mono',monospace",minWidth:28,textAlign:"right"}}>{d===0?"today":`${d}d`}</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// COURSES PAGE
// ─────────────────────────────────────────────
function CoursesPage({ctx}) {
  const {courses,setCourses,showToast} = ctx;
  const [selected, setSelected] = useState(null);
  const [showAdd, setShowAdd] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editData, setEditData] = useState(null);
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [linkUrl,  setLinkUrl]  = useState("");
  const [linkLabel,setLinkLabel]= useState("");
  const [noteText, setNoteText] = useState("");
  const [showNote, setShowNote] = useState(false);

  const courseKeys = Object.keys(courses);
  const selCourse = selected ? courses[selected] : null;

  const addLink = () => {
    if (!linkUrl.trim()) return;
    setCourses(prev=>({
      ...prev,
      [selected]:{...prev[selected],links:[...(prev[selected].links||[]),{id:mkid(),url:linkUrl.trim(),label:linkLabel.trim()||linkUrl.trim()}]}
    }));
    setLinkUrl(""); setLinkLabel(""); setShowLinkModal(false);
    showToast("Link added!", true);
  };
  const removeLink = (lid) => {
    setCourses(prev=>({...prev,[selected]:{...prev[selected],links:(prev[selected].links||[]).filter(l=>l.id!==lid)}}));
    showToast("Link removed.");
  };
  const saveNote = () => {
    setCourses(prev=>({...prev,[selected]:{...prev[selected],note:noteText}}));
    setShowNote(false);
    showToast("Note saved!", true);
  };
  const deleteCourse = (c) => {
    if (!confirm(`Remove course "${c}"?`)) return;
    const nc = {...courses};
    delete nc[c];
    setCourses(nc);
    if (selected===c) setSelected(null);
    showToast("Course removed.");
  };
  const startEdit = (c) => {
    setEditData({...courses[c], code:c});
    setEditMode(true);
  };
  const saveEdit = () => {
    if (!editData.code) return;
    const {code,...rest} = editData;
    const nc = {...courses};
    // if key changed
    const oldKey = Object.keys(courses).find(k=>k===selected);
    if (oldKey && oldKey!==code) {
      delete nc[oldKey];
    }
    nc[code] = rest;
    setCourses(nc);
    setSelected(code);
    setEditMode(false);
    showToast("Course updated!", true);
  };

  if (selected && editMode && editData) {
    return (
      <div style={{maxWidth:600,margin:"0 auto",padding:"1.5rem 1rem"}}>
        <button onClick={()=>setEditMode(false)} style={backBtn}>← Back</button>
        <h2 style={{fontSize:16,fontWeight:600,marginBottom:"1.5rem",color:"#e8eaf0"}}>Edit Course</h2>
        <CourseForm data={editData} onChange={setEditData} />
        <div style={{display:"flex",gap:8,marginTop:"1.5rem"}}>
          <button onClick={saveEdit} style={btnAccent}>Save Changes</button>
          <button onClick={()=>setEditMode(false)} style={btnGhost}>Cancel</button>
        </div>
      </div>
    );
  }

  if (selected && selCourse) {
    return (
      <div style={{maxWidth:700,margin:"0 auto",padding:"1.5rem 1rem"}}>
        <button onClick={()=>setSelected(null)} style={backBtn}>← All Courses</button>
        <div style={{display:"flex",alignItems:"flex-start",gap:14,marginBottom:"1.5rem",flexWrap:"wrap"}}>
          <div style={{width:48,height:48,borderRadius:12,background:selCourse.bg,border:`2px solid ${selCourse.color}`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,flexShrink:0}}>📖</div>
          <div style={{flex:1}}>
            <div style={{fontSize:20,fontWeight:700,color:selCourse.txt}}>{selected}</div>
            <div style={{fontSize:13,color:"#8b91a8"}}>{selCourse.fullName}</div>
            <div style={{fontSize:11,color:"#555d73",marginTop:2,fontFamily:"'DM Mono',monospace"}}>Section {selCourse.section} · {selCourse.faculty} · {selCourse.credits} cr</div>
          </div>
          <button onClick={()=>startEdit(selected)} style={btnGhost}>Edit</button>
        </div>

        {/* Notes */}
        <div style={{background:"#161b27",border:"1px solid rgba(255,255,255,0.07)",borderRadius:12,padding:"14px",marginBottom:14}}>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:8}}>
            <span style={{fontSize:11,fontWeight:600,color:"#555d73",textTransform:"uppercase",letterSpacing:".07em",fontFamily:"'DM Mono',monospace"}}>Notes</span>
            <button onClick={()=>{setNoteText(selCourse.note||"");setShowNote(true);}} style={{fontSize:11,padding:"3px 10px",borderRadius:6,border:"1px solid rgba(255,255,255,0.1)",background:"transparent",color:"#8b91a8",cursor:"pointer"}}>{selCourse.note?"Edit":"Add note"}</button>
          </div>
          {selCourse.note ? <div style={{fontSize:13,color:"#e8eaf0",lineHeight:1.6,whiteSpace:"pre-wrap"}}>{selCourse.note}</div> : <div style={{fontSize:12,color:"#555d73"}}>No notes yet.</div>}
        </div>

        {/* Links */}
        <div style={{background:"#161b27",border:"1px solid rgba(255,255,255,0.07)",borderRadius:12,padding:"14px",marginBottom:14}}>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:8}}>
            <span style={{fontSize:11,fontWeight:600,color:"#555d73",textTransform:"uppercase",letterSpacing:".07em",fontFamily:"'DM Mono',monospace"}}>Resources & Links</span>
            <button onClick={()=>setShowLinkModal(true)} style={{fontSize:11,padding:"3px 10px",borderRadius:6,border:"1px solid rgba(212,168,75,0.25)",background:"rgba(212,168,75,0.06)",color:"#d4a84b",cursor:"pointer"}}>+ Add link</button>
          </div>
          {(selCourse.links||[]).length===0 ? <div style={{fontSize:12,color:"#555d73"}}>No links yet. Add slides, drive folders, or references.</div>
          : (selCourse.links||[]).map(l=>(
            <div key={l.id} style={{display:"flex",alignItems:"center",gap:8,padding:"7px 0",borderBottom:"1px solid rgba(255,255,255,0.05)"}}>
              <span style={{fontSize:14}}>🔗</span>
              <a href={l.url} target="_blank" rel="noopener noreferrer" style={{flex:1,fontSize:13,color:"#82bfff",textDecoration:"none",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{l.label}</a>
              <button onClick={()=>removeLink(l.id)} style={{fontSize:10,padding:"2px 7px",borderRadius:5,border:"1px solid rgba(255,80,80,0.15)",background:"transparent",color:"rgba(255,100,100,0.4)",cursor:"pointer",flexShrink:0}}>✕</button>
            </div>
          ))}
        </div>

        {/* Danger */}
        <button onClick={()=>deleteCourse(selected)} style={{fontSize:12,padding:"7px 16px",borderRadius:8,border:"1px solid rgba(255,80,80,0.2)",background:"transparent",color:"rgba(255,100,100,0.6)",cursor:"pointer"}}>Remove Course</button>

        {/* Note modal */}
        {showNote && (
          <Modal title="Course Note" onClose={()=>setShowNote(false)}>
            <div style={{marginBottom:12}}>
              <label style={labelStyle}>Note</label>
              <textarea value={noteText} onChange={e=>setNoteText(e.target.value)} rows={5} style={{...inputStyle,resize:"vertical"}} placeholder="Add notes, syllabus highlights, etc." />
            </div>
            <div style={{display:"flex",gap:8,justifyContent:"flex-end"}}>
              <button onClick={()=>setShowNote(false)} style={btnGhost}>Cancel</button>
              <button onClick={saveNote} style={btnAccent}>Save</button>
            </div>
          </Modal>
        )}
        {/* Link modal */}
        {showLinkModal && (
          <Modal title="Add Resource Link" onClose={()=>setShowLinkModal(false)}>
            <div style={{marginBottom:12}}>
              <label style={labelStyle}>URL</label>
              <input value={linkUrl} onChange={e=>setLinkUrl(e.target.value)} style={inputStyle} placeholder="https://..." />
            </div>
            <div style={{marginBottom:12}}>
              <label style={labelStyle}>Label (optional)</label>
              <input value={linkLabel} onChange={e=>setLinkLabel(e.target.value)} style={inputStyle} placeholder="Lecture slides, Drive folder..." />
            </div>
            <div style={{display:"flex",gap:8,justifyContent:"flex-end"}}>
              <button onClick={()=>setShowLinkModal(false)} style={btnGhost}>Cancel</button>
              <button onClick={addLink} style={btnAccent}>Add</button>
            </div>
          </Modal>
        )}
      </div>
    );
  }

  return (
    <div style={{maxWidth:700,margin:"0 auto",padding:"1.5rem 1rem"}}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:"1.5rem",flexWrap:"wrap",gap:8}}>
        <div>
          <h2 style={{fontSize:16,fontWeight:600,color:"#e8eaf0"}}>My Courses</h2>
          <p style={{fontSize:12,color:"#555d73",marginTop:2}}>{courseKeys.length} courses enrolled</p>
        </div>
        <button onClick={()=>setShowAdd(true)} style={btnAccent}>+ Add Course</button>
      </div>

      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(280px,1fr))",gap:10}}>
        {courseKeys.map(c=>{
          const cc = colorForCourse(courses,c);
          return (
            <div key={c} onClick={()=>setSelected(c)} style={{background:"#161b27",border:`1px solid rgba(255,255,255,0.07)`,borderLeft:`3px solid ${cc.color}`,borderRadius:"0 12px 12px 0",padding:"14px 16px",cursor:"pointer",transition:"all .15s",display:"flex",flexDirection:"column",gap:6}}>
              <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
                <span style={{fontSize:14,fontWeight:700,color:cc.txt}}>{c}</span>
                <span style={{fontSize:10,color:"#555d73",fontFamily:"'DM Mono',monospace"}}>{cc.credits} cr</span>
              </div>
              <div style={{fontSize:12,color:"#8b91a8"}}>{cc.fullName}</div>
              <div style={{fontSize:10,color:"#555d73",display:"flex",gap:10,flexWrap:"wrap"}}>
                <span>Section {cc.section}</span>
                <span>{cc.faculty}</span>
              </div>
              <div style={{display:"flex",gap:6,marginTop:2}}>
                {(cc.links||[]).length>0 && <span style={{fontSize:10,padding:"2px 7px",borderRadius:5,background:cc.bg,color:cc.txt}}>{(cc.links||[]).length} link{(cc.links||[]).length!==1?"s":""}</span>}
                {cc.note && <span style={{fontSize:10,padding:"2px 7px",borderRadius:5,background:"rgba(255,255,255,0.05)",color:"#555d73"}}>Note</span>}
              </div>
            </div>
          );
        })}
      </div>
      {courseKeys.length===0 && <EmptyState icon="📚" msg="No courses yet. Add your first course." />}

      {showAdd && <AddCourseModal ctx={ctx} onClose={()=>setShowAdd(false)} />}
    </div>
  );
}

function CourseForm({data, onChange}) {
  const colors = COURSE_COLORS;
  return (
    <div style={{display:"flex",flexDirection:"column",gap:12}}>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
        <div>
          <label style={labelStyle}>Course Code</label>
          <input value={data.code||""} onChange={e=>onChange({...data,code:e.target.value.toUpperCase()})} style={inputStyle} placeholder="CSE 370" />
        </div>
        <div>
          <label style={labelStyle}>Credits</label>
          <input type="number" value={data.credits||3} onChange={e=>onChange({...data,credits:Number(e.target.value)})} style={inputStyle} min={1} max={6} />
        </div>
      </div>
      <div>
        <label style={labelStyle}>Full Name</label>
        <input value={data.fullName||""} onChange={e=>onChange({...data,fullName:e.target.value})} style={inputStyle} placeholder="Database Systems" />
      </div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
        <div>
          <label style={labelStyle}>Faculty</label>
          <input value={data.faculty||""} onChange={e=>onChange({...data,faculty:e.target.value})} style={inputStyle} placeholder="Dr. Ahmed" />
        </div>
        <div>
          <label style={labelStyle}>Section</label>
          <input value={data.section||""} onChange={e=>onChange({...data,section:e.target.value})} style={inputStyle} placeholder="01" />
        </div>
      </div>
      <div>
        <label style={labelStyle}>Color</label>
        <div style={{display:"flex",gap:8,flexWrap:"wrap",marginTop:4}}>
          {colors.map((c,i)=>(
            <div key={i} onClick={()=>onChange({...data,color:c.color,bg:c.bg,txt:c.txt})} style={{width:28,height:28,borderRadius:"50%",background:c.color,cursor:"pointer",border:data.color===c.color?"3px solid #fff":"3px solid transparent",transition:"border .1s"}}/>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// PROFILE PAGE
// ─────────────────────────────────────────────
function ProfilePage({ctx}) {
  const {profile,setProfile,courses,items,doneSet,showToast} = ctx;
  const [editing, setEditing] = useState(false);
  const [draft,   setDraft]   = useState({...profile});

  const AVATARS = ["🐇","🦊","🐻","🦁","🐯","🦄","🐧","🐸","🦋","🐙"];

  const save = () => {
    setProfile({...draft});
    setEditing(false);
    showToast("Profile saved!", true);
  };

  const totalCredits = Object.values(courses).reduce((s,c)=>s+(c.credits||0),0);
  const donePct = items.length ? Math.round(doneSet.size/items.length*100) : 0;
  const pending = items.filter(i=>!doneSet.has(i.id)&&i.date>=getToday()).length;

  if (editing) {
    return (
      <div style={{maxWidth:560,margin:"0 auto",padding:"1.5rem 1rem"}}>
        <button onClick={()=>setEditing(false)} style={backBtn}>← Cancel</button>
        <h2 style={{fontSize:16,fontWeight:600,color:"#e8eaf0",marginBottom:"1.5rem"}}>Edit Profile</h2>

        <div style={{marginBottom:12}}>
          <label style={labelStyle}>Avatar</label>
          <div style={{display:"flex",gap:8,flexWrap:"wrap",marginTop:4}}>
            {AVATARS.map(a=>(
              <button key={a} onClick={()=>setDraft({...draft,avatar:a})} style={{width:36,height:36,borderRadius:8,border:`2px solid ${draft.avatar===a?"rgba(212,168,75,0.6)":"rgba(255,255,255,0.1)"}`,background:draft.avatar===a?"rgba(212,168,75,0.1)":"transparent",fontSize:18,cursor:"pointer"}}>{a}</button>
            ))}
          </div>
        </div>

        {[
          {key:"name",label:"Name",placeholder:"Your name"},
          {key:"university",label:"University",placeholder:"Your university"},
          {key:"department",label:"Department",placeholder:"CSE"},
          {key:"studentId",label:"Student ID",placeholder:"Optional"},
          {key:"currentSemester",label:"Current Semester",placeholder:"Spring 2026"},
        ].map(f=>(
          <div key={f.key} style={{marginBottom:12}}>
            <label style={labelStyle}>{f.label}</label>
            <input value={draft[f.key]||""} onChange={e=>setDraft({...draft,[f.key]:e.target.value})} style={inputStyle} placeholder={f.placeholder} />
          </div>
        ))}

        <div style={{marginBottom:12}}>
          <label style={labelStyle}>Current Credits</label>
          <input type="number" value={draft.currentCredits||0} onChange={e=>setDraft({...draft,currentCredits:Number(e.target.value)})} style={inputStyle} min={0} max={30} />
        </div>

        <div style={{marginBottom:16}}>
          <label style={labelStyle}>Bio</label>
          <textarea value={draft.bio||""} onChange={e=>setDraft({...draft,bio:e.target.value})} rows={3} style={{...inputStyle,resize:"vertical"}} placeholder="A short bio..." />
        </div>

        <div style={{display:"flex",gap:8}}>
          <button onClick={save} style={btnAccent}>Save Profile</button>
          <button onClick={()=>setEditing(false)} style={btnGhost}>Cancel</button>
        </div>
      </div>
    );
  }

  return (
    <div style={{maxWidth:560,margin:"0 auto",padding:"1.5rem 1rem"}}>
      {/* Card */}
      <div style={{background:"#161b27",border:"1px solid rgba(255,255,255,0.07)",borderRadius:16,padding:"24px",marginBottom:"1.5rem",textAlign:"center"}}>
        <div style={{width:72,height:72,borderRadius:"50%",background:"rgba(212,168,75,0.12)",border:"2px solid rgba(212,168,75,0.35)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:36,margin:"0 auto 12px"}}>{profile.avatar||"🐇"}</div>
        <div style={{fontSize:20,fontWeight:700,color:"#e8eaf0"}}>{profile.name}</div>
        <div style={{fontSize:13,color:"#8b91a8",marginTop:2}}>{profile.university}</div>
        <div style={{fontSize:11,color:"#555d73",marginTop:4,fontFamily:"'DM Mono',monospace"}}>{profile.department} · {profile.currentSemester}</div>
        {profile.studentId && <div style={{fontSize:11,color:"#555d73",fontFamily:"'DM Mono',monospace",marginTop:2}}>ID: {profile.studentId}</div>}
        {profile.bio && <div style={{fontSize:13,color:"#8b91a8",marginTop:12,lineHeight:1.6,borderTop:"1px solid rgba(255,255,255,0.06)",paddingTop:12}}>{profile.bio}</div>}
        <button onClick={()=>{setDraft({...profile});setEditing(true);}} style={{...btnAccent,marginTop:16}}>Edit Profile</button>
      </div>

      {/* Stats */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(2,1fr)",gap:10,marginBottom:"1.5rem"}}>
        {[
          {label:"Enrolled Credits",val:totalCredits,icon:"🎓"},
          {label:"Reg. Credits",val:profile.currentCredits,icon:"📊"},
          {label:"Completion",val:`${donePct}%`,icon:"✅"},
          {label:"Pending",val:pending,icon:"⏳"},
        ].map(s=>(
          <div key={s.label} style={{background:"#161b27",border:"1px solid rgba(255,255,255,0.07)",borderRadius:12,padding:"14px 16px",display:"flex",alignItems:"center",gap:12}}>
            <span style={{fontSize:24}}>{s.icon}</span>
            <div>
              <div style={{fontSize:22,fontWeight:700,color:"#e8eaf0"}}>{s.val}</div>
              <div style={{fontSize:10,color:"#555d73",fontFamily:"'DM Mono',monospace",textTransform:"uppercase",letterSpacing:".05em"}}>{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Progress bar */}
      <div style={{background:"#161b27",border:"1px solid rgba(255,255,255,0.07)",borderRadius:12,padding:"14px 16px"}}>
        <div style={{display:"flex",justifyContent:"space-between",marginBottom:8}}>
          <span style={{fontSize:12,fontWeight:500,color:"#8b91a8"}}>Semester Progress</span>
          <span style={{fontSize:12,fontFamily:"'DM Mono',monospace",color:"#6dddb0"}}>{donePct}%</span>
        </div>
        <div style={{background:"rgba(255,255,255,0.06)",borderRadius:20,height:8,overflow:"hidden"}}>
          <div style={{height:"100%",width:`${donePct}%`,background:"linear-gradient(90deg,#2dcb8a,#4a9eff)",borderRadius:20,transition:"width .4s ease"}}/>
        </div>
        <div style={{display:"flex",justifyContent:"space-between",marginTop:6}}>
          <span style={{fontSize:10,color:"#555d73"}}>{doneSet.size} done</span>
          <span style={{fontSize:10,color:"#555d73"}}>{items.length-doneSet.size} remaining</span>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// MODALS
// ─────────────────────────────────────────────
function AddItemModal({ctx,defaultCourse,onClose}) {
  const {courses,items,setItems,tbaItems,setTbaItems,showToast} = ctx;
  const courseKeys = Object.keys(courses);
  const [course, setCourse]  = useState(defaultCourse||courseKeys[0]||"");
  const [type,   setType]    = useState("Quiz");
  const [desc,   setDesc]    = useState("");
  const [date,   setDate]    = useState("");
  const [time,   setTime]    = useState("");

  const save = () => {
    if (!desc.trim()) { showToast("Please enter a description."); return; }
    if (!course)      { showToast("Select a course."); return; }
    if (date) {
      setItems(prev=>[...prev,{id:mkid(),date,course,type,desc:desc.trim(),time:time.trim()}].sort((a,b)=>a.date>b.date?1:-1));
    } else {
      setTbaItems(prev=>[...prev,{id:mkid(),course,desc:desc.trim()}]);
    }
    showToast("Added!", true);
    onClose();
  };

  return (
    <Modal title="Add Deadline" onClose={onClose}>
      <div style={{marginBottom:12}}>
        <label style={labelStyle}>Course</label>
        <select value={course} onChange={e=>setCourse(e.target.value)} style={inputStyle}>
          {courseKeys.map(c=><option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      <div style={{marginBottom:12}}>
        <label style={labelStyle}>Type</label>
        <select value={type} onChange={e=>setType(e.target.value)} style={inputStyle}>
          {ITEM_TYPES.map(t=><option key={t} value={t}>{t}</option>)}
        </select>
      </div>
      <div style={{marginBottom:12}}>
        <label style={labelStyle}>Description</label>
        <input value={desc} onChange={e=>setDesc(e.target.value)} style={inputStyle} placeholder="What is this deadline?" />
      </div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:12}}>
        <div>
          <label style={labelStyle}>Date (leave blank for TBA)</label>
          <input type="date" value={date} onChange={e=>setDate(e.target.value)} style={inputStyle} />
        </div>
        <div>
          <label style={labelStyle}>Time</label>
          <input value={time} onChange={e=>setTime(e.target.value)} style={inputStyle} placeholder="11:59 PM" />
        </div>
      </div>
      <div style={{display:"flex",gap:8,justifyContent:"flex-end"}}>
        <button onClick={onClose} style={btnGhost}>Cancel</button>
        <button onClick={save} style={btnAccent}>Add</button>
      </div>
    </Modal>
  );
}

function AddCourseModal({ctx, onClose}) {
  const {courses,setCourses,showToast} = ctx;
  const [data, setData] = useState({
    code:"",fullName:"",faculty:"",section:"01",credits:3,
    color:COURSE_COLORS[0].color,bg:COURSE_COLORS[0].bg,txt:COURSE_COLORS[0].txt,
    links:[],files:[],note:""
  });

  const save = () => {
    const code = data.code.trim().toUpperCase();
    if (!code) { showToast("Enter a course code."); return; }
    if (courses[code]) { showToast("Course already exists."); return; }
    const {code:_,...rest} = data;
    setCourses(prev=>({...prev,[code]:rest}));
    showToast("Course added!", true);
    onClose();
  };

  return (
    <Modal title="Add Course" onClose={onClose}>
      <CourseForm data={data} onChange={setData} />
      <div style={{display:"flex",gap:8,justifyContent:"flex-end",marginTop:"1.25rem"}}>
        <button onClick={onClose} style={btnGhost}>Cancel</button>
        <button onClick={save} style={btnAccent}>Add Course</button>
      </div>
    </Modal>
  );
}

function RoutineModal({ctx, editItem, onClose}) {
  const {courses,routine,setRoutine,showToast} = ctx;
  const courseKeys = Object.keys(courses);
  const isEdit = !!editItem;
  const [data, setData] = useState(editItem ? {...editItem} : {
    course:courseKeys[0]||"",type:"Lecture",day:"Sunday",
    startTime:"08:00",endTime:"09:30",room:"",section:""
  });

  const save = () => {
    if (!data.course) { showToast("Select a course."); return; }
    if (isEdit) {
      setRoutine(prev=>prev.map(r=>r.id===data.id?data:r));
    } else {
      setRoutine(prev=>[...prev,{...data,id:mkid()}]);
    }
    showToast(isEdit?"Updated!":"Added!", true);
    onClose();
  };
  const del = () => {
    if (!confirm("Remove this class?")) return;
    setRoutine(prev=>prev.filter(r=>r.id!==data.id));
    showToast("Removed.");
    onClose();
  };

  return (
    <Modal title={isEdit?"Edit Class":"Add Class"} onClose={onClose}>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:12}}>
        <div>
          <label style={labelStyle}>Course</label>
          <select value={data.course} onChange={e=>setData({...data,course:e.target.value})} style={inputStyle}>
            {courseKeys.map(c=><option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label style={labelStyle}>Type</label>
          <select value={data.type} onChange={e=>setData({...data,type:e.target.value})} style={inputStyle}>
            {ROUTINE_TYPES.map(t=><option key={t} value={t}>{t}</option>)}
          </select>
        </div>
      </div>
      <div style={{marginBottom:12}}>
        <label style={labelStyle}>Day</label>
        <select value={data.day} onChange={e=>setData({...data,day:e.target.value})} style={inputStyle}>
          {DAYS_FULL.map(d=><option key={d} value={d}>{d}</option>)}
        </select>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10,marginBottom:12}}>
        <div>
          <label style={labelStyle}>Start</label>
          <input type="time" value={data.startTime} onChange={e=>setData({...data,startTime:e.target.value})} style={inputStyle} />
        </div>
        <div>
          <label style={labelStyle}>End</label>
          <input type="time" value={data.endTime} onChange={e=>setData({...data,endTime:e.target.value})} style={inputStyle} />
        </div>
        <div>
          <label style={labelStyle}>Room</label>
          <input value={data.room} onChange={e=>setData({...data,room:e.target.value})} style={inputStyle} placeholder="3B01" />
        </div>
      </div>
      <div style={{display:"flex",gap:8,justifyContent:"flex-end",marginTop:4}}>
        {isEdit && <button onClick={del} style={{fontSize:12,padding:"7px 14px",borderRadius:8,border:"1px solid rgba(255,80,80,0.2)",background:"transparent",color:"rgba(255,100,100,0.6)",cursor:"pointer",marginRight:"auto"}}>Delete</button>}
        <button onClick={onClose} style={btnGhost}>Cancel</button>
        <button onClick={save} style={btnAccent}>{isEdit?"Save":"Add"}</button>
      </div>
    </Modal>
  );
}

// ─────────────────────────────────────────────
// SHARED COMPONENTS
// ─────────────────────────────────────────────
function Modal({title,onClose,children}) {
  return (
    <div style={{position:"fixed",inset:0,zIndex:200,background:"rgba(5,8,18,0.85)",display:"flex",alignItems:"center",justifyContent:"center",padding:"1rem"}} onClick={e=>{if(e.target===e.currentTarget)onClose();}}>
      <div style={{background:"#161b27",border:"1px solid rgba(255,255,255,0.13)",borderRadius:16,padding:"24px",width:"100%",maxWidth:480,maxHeight:"90vh",overflowY:"auto",boxShadow:"0 20px 60px rgba(0,0,0,0.5)"}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:20}}>
          <h2 style={{fontSize:15,fontWeight:600,color:"#e8eaf0"}}>{title}</h2>
          <button onClick={onClose} style={{background:"transparent",border:"none",color:"#555d73",cursor:"pointer",fontSize:18,lineHeight:1}}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

function EmptyState({icon,msg}) {
  return (
    <div style={{textAlign:"center",padding:"3rem 0",color:"#555d73"}}>
      <div style={{fontSize:32,marginBottom:8}}>{icon}</div>
      <div style={{fontSize:13}}>{msg}</div>
    </div>
  );
}

// ─────────────────────────────────────────────
// STYLES (shared style objects)
// ─────────────────────────────────────────────
const btnAccent = {
  padding:"7px 16px",fontSize:12,fontWeight:500,borderRadius:8,
  border:"1px solid rgba(212,168,75,0.3)",background:"rgba(212,168,75,0.1)",
  color:"#d4a84b",cursor:"pointer",fontFamily:"'DM Sans',sans-serif",
  whiteSpace:"nowrap",transition:"all .15s",
};
const btnGhost = {
  padding:"7px 16px",fontSize:12,fontWeight:500,borderRadius:8,
  border:"1px solid rgba(255,255,255,0.1)",background:"transparent",
  color:"#8b91a8",cursor:"pointer",fontFamily:"'DM Sans',sans-serif",
  whiteSpace:"nowrap",
};
const backBtn = {
  background:"transparent",border:"none",color:"#8b91a8",cursor:"pointer",
  fontSize:13,padding:"0 0 16px 0",display:"block",fontFamily:"'DM Sans',sans-serif",
};
const navArrow = {
  background:"#161b27",border:"1px solid rgba(255,255,255,0.1)",color:"#8b91a8",
  cursor:"pointer",fontSize:18,width:32,height:32,borderRadius:8,
  display:"flex",alignItems:"center",justifyContent:"center",
};
const inputStyle = {
  width:"100%",padding:"8px 12px",background:"#1e2536",border:"1px solid rgba(255,255,255,0.1)",
  borderRadius:8,color:"#e8eaf0",fontFamily:"'DM Sans',sans-serif",fontSize:13,outline:"none",
  boxSizing:"border-box",
};
const inputSm = {
  padding:"4px 8px",background:"#1e2536",border:"1px solid rgba(255,255,255,0.1)",
  borderRadius:6,color:"#e8eaf0",fontFamily:"'DM Mono',monospace",fontSize:11,outline:"none",
};
const labelStyle = {
  display:"block",fontSize:10,color:"#555d73",textTransform:"uppercase",
  letterSpacing:".07em",marginBottom:5,fontFamily:"'DM Mono',monospace",
};
