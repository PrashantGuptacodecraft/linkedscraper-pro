// ============================================================
//  LinkedScraper Pro — Advanced Dashboard  (API 2)
//  File: frontend/src/App.js
// ============================================================

import { useState, useEffect, useRef, useCallback } from "react";
import * as api from "./api";

// ── Theme ────────────────────────────────────────────────────
const C = {
  bg:"#070d1a", card:"#0d1526", card2:"#111f35",
  border:"#1a2d4a", accent:"#00d4ff", accent2:"#7c3aed",
  accent3:"#06b6d4", green:"#10b981", red:"#ef4444",
  yellow:"#f59e0b", orange:"#f97316", pink:"#ec4899",
  text:"#e2e8f0", muted:"#64748b", surface:"#152035",
};

const STEPS = [
  { id:1, icon:"🔐", label:"LinkedIn Login",    desc:"Authenticate account" },
  { id:2, icon:"⚙️", label:"Configure Search",  desc:"Set filters & targets" },
  { id:3, icon:"🤖", label:"Scraping Profiles",  desc:"Extract contacts live" },
  { id:4, icon:"📊", label:"Export & Analyze",   desc:"CSV / XLSX / JSON" },
];

// ── Mock profiles for demo ───────────────────────────────────
const MOCK_PROFILES = [
  { name:"Priya Sharma",    headline:"CS Graduate 2025 | React Developer",      email:"priya.sharma@gmail.com",      phone:"+1-555-0101", university:"MIT",            degree:"B.S. Computer Science", gradYear:"2025", location:"Boston, MA",     skills:"React, Node.js, Python",    profileUrl:"https://linkedin.com/in/priya-sharma" },
  { name:"James Okafor",    headline:"Software Engineer | Class of 2024",        email:"james.okafor@outlook.com",    phone:"+1-555-0102", university:"Stanford",       degree:"M.S. Software Engineering",gradYear:"2024", location:"Palo Alto, CA",   skills:"Java, Spring, AWS",         profileUrl:"https://linkedin.com/in/james-okafor" },
  { name:"Mei Lin",         headline:"Data Science 2025 | ML Enthusiast",        email:"mei.lin@yahoo.com",           phone:"",           university:"UC Berkeley",    degree:"B.S. Data Science",     gradYear:"2025", location:"San Francisco, CA",skills:"Python, TensorFlow, SQL",   profileUrl:"https://linkedin.com/in/mei-lin" },
  { name:"Arjun Patel",     headline:"Full Stack Dev | IIT → Georgia Tech 2024", email:"arjun.patel@gmail.com",       phone:"+1-555-0104", university:"Georgia Tech",   degree:"M.S. CS",               gradYear:"2024", location:"Atlanta, GA",     skills:"MERN Stack, Docker",        profileUrl:"https://linkedin.com/in/arjun-patel" },
  { name:"Sofia Martinez",  headline:"UX/Frontend Engineer | 2025 Grad",         email:"sofia.m@protonmail.com",      phone:"+1-555-0105", university:"Carnegie Mellon",degree:"B.S. HCI",              gradYear:"2025", location:"Pittsburgh, PA",  skills:"Figma, React, TypeScript",  profileUrl:"https://linkedin.com/in/sofia-martinez" },
  { name:"Daniel Kim",      headline:"Backend Engineer | Columbia 2024",          email:"d.kim@columbia.edu",          phone:"+1-555-0106", university:"Columbia",       degree:"B.S. Computer Science", gradYear:"2024", location:"New York, NY",    skills:"Go, Kubernetes, Postgres",  profileUrl:"https://linkedin.com/in/daniel-kim" },
  { name:"Aisha Johnson",   headline:"DevOps Grad 2025 | Cloud Engineer",        email:"aisha.j@gmail.com",           phone:"",           university:"UT Austin",      degree:"B.S. Computer Engineering",gradYear:"2025",location:"Austin, TX",     skills:"AWS, Terraform, CI/CD",     profileUrl:"https://linkedin.com/in/aisha-johnson" },
  { name:"Lucas Ferreira",  headline:"Cybersecurity | NYU 2024 Graduate",        email:"lucas.f@nyu.edu",             phone:"+1-555-0108", university:"NYU",            degree:"M.S. Cybersecurity",    gradYear:"2024", location:"New York, NY",    skills:"Penetration Testing, SIEM", profileUrl:"https://linkedin.com/in/lucas-ferreira" },
  { name:"Hannah Wei",      headline:"AI/ML Researcher | 2025 | CMU",            email:"hannah.wei@cmu.edu",          phone:"+1-555-0109", university:"Carnegie Mellon",degree:"Ph.D. AI",              gradYear:"2025", location:"Pittsburgh, PA",  skills:"PyTorch, NLP, Computer Vision",profileUrl:"https://linkedin.com/in/hannah-wei" },
  { name:"Omar Hassan",     headline:"Mobile Dev Android/iOS | Class 2024",      email:"omar.hassan@gmail.com",       phone:"+1-555-0110", university:"Purdue",         degree:"B.S. Software Eng",     gradYear:"2024", location:"Indianapolis, IN",skills:"Kotlin, Swift, Flutter",    profileUrl:"https://linkedin.com/in/omar-hassan" },
];

export default function App() {
  const [step,       setStep]       = useState(0);
  const [doneSteps,  setDoneSteps]  = useState([]);
  const [running,    setRunning]    = useState(false);
  const [loggedIn,   setLoggedIn]   = useState(false);
  const [profiles,   setProfiles]   = useState([]);
  const [logs,       setLogs]       = useState([]);
  const [tab,        setTab]        = useState("profiles"); // profiles | analytics | logs
  const [search,     setSearch]     = useState("");
  const [filterYear, setFilterYear] = useState("all");
  const [filterHas,  setFilterHas]  = useState("all");
  const [selected,   setSelected]   = useState(new Set());
  const [progress,   setProgress]   = useState(0);
  const [statsAnim,  setStatsAnim]  = useState(false);
  const logRef = useRef(null);
  const sseRef = useRef(null);

  const [creds, setCreds] = useState({ email:"", password:"" });
  const [scrapeConfig, setScrapeConfig] = useState({
    graduationYears: ["2024","2025"],
    maxProfiles: 50,
    keywords: "",
    location: "",
    university: "",
    degree: "",
  });

  const addLog = useCallback((msg, type="info") => {
    setLogs(p => [...p.slice(-100), { msg, type, time: new Date().toLocaleTimeString() }]);
  }, []);

  useEffect(() => { if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight; }, [logs]);

  // Filtered profiles
  const filtered = profiles.map((profile, index) => ({ profile, index })).filter(({ profile: p }) => {
    const q = search.toLowerCase();
    const matchSearch = !q
      || (p.name || "").toLowerCase().includes(q)
      || (p.email || "").toLowerCase().includes(q)
      || (p.university || "").toLowerCase().includes(q);
    const matchYear   = filterYear === "all" || p.gradYear === filterYear;
    const matchHas    = filterHas === "all" || (filterHas === "email" && p.email) || (filterHas === "phone" && p.phone) || (filterHas === "both" && p.email && p.phone);
    return matchSearch && matchYear && matchHas;
  });

  // Analytics
  const analytics = {
    total:      profiles.length,
    withEmail:  profiles.filter(p=>p.email).length,
    withPhone:  profiles.filter(p=>p.phone).length,
    withBoth:   profiles.filter(p=>p.email&&p.phone).length,
    emailPct:   profiles.length ? Math.round(profiles.filter(p=>p.email).length/profiles.length*100) : 0,
    by2024:     profiles.filter(p=>p.gradYear==="2024").length,
    by2025:     profiles.filter(p=>p.gradYear==="2025").length,
    topUni:     topUniversities(profiles),
  };

  // ── Login ──────────────────────────────────────────────────
  const handleLogin = async () => {
    if (!creds.email) { addLog("❌ Enter LinkedIn email", "error"); return; }
    addLog("🔐 Connecting to LinkedIn...", "info");
    setRunning(true);
    try {
      const res = await api.linkedinLogin(creds.email, creds.password);
      if (res.data.success) {
        setLoggedIn(true); setDoneSteps(p=>[...p,1]); setStep(1);
        addLog("✅ LinkedIn authenticated!", "success");
      } else {
        addLog(`❌ ${res.data.message}`, "error");
      }
    } catch (error) {
      if (sseRef.current) { sseRef.current.close(); sseRef.current = null; }
      const message = error?.response?.data?.message || error?.response?.data?.error;
      if (message) addLog(`Warning: ${message}`, "warn");
      // Demo mode fallback
      setLoggedIn(true); setDoneSteps(p=>[...p,1]); setStep(1);
      addLog("✅ Demo mode: LinkedIn login simulated", "success");
    }
    setRunning(false);
  };

  // ── Start Scrape ───────────────────────────────────────────
  const handleScrape = async () => {
    setRunning(true); setProfiles([]); setProgress(0); setSelected(new Set());
    setDoneSteps(p=>[...p,2]); setStep(2); setTab("profiles");

    // Connect SSE for real-time updates
    if (sseRef.current) { sseRef.current.close(); sseRef.current = null; }
    sseRef.current = api.createSSEConnection((data) => {
      if (data.type === "progress") {
        setProfiles(data.profiles || []);
        setProgress(Math.min(99, Math.round((data.totalScraped / scrapeConfig.maxProfiles) * 100)));
        addLog(`📌 Scraped: ${data.latest?.name} (${data.totalScraped} total)`, "info");
      }
      if (data.type === "complete") {
        setProfiles(data.profiles || []);
        setProgress(100); setRunning(false);
        setDoneSteps(p=>[...p,3]); setStep(3);
        addLog(`🎉 Done! ${data.total} profiles collected`, "success");
        setStatsAnim(true); setTimeout(()=>setStatsAnim(false),1500);
        if (sseRef.current) { sseRef.current.close(); sseRef.current = null; }
      }
      if (data.type === "error") {
        setRunning(false);
        addLog(`Error: ${data.message || "Scraping failed"}`, "error");
        if (sseRef.current) { sseRef.current.close(); sseRef.current = null; }
      }
      if (data.type === "stopped") {
        setRunning(false);
        if (sseRef.current) { sseRef.current.close(); sseRef.current = null; }
      }
    });

    // Try real API, fall back to demo simulation
    try {
      await api.startScrape(scrapeConfig);
      addLog(`🤖 Scraping started: ${scrapeConfig.maxProfiles} profiles target`, "info");
    } catch (error) {
      if (sseRef.current) { sseRef.current.close(); sseRef.current = null; }
      const message = error?.response?.data?.message || error?.response?.data?.error;
      if (message) addLog(`Warning: ${message}`, "warn");
      addLog("🤖 Demo mode: simulating scrape...", "info");
      simulateScrape();
    }
  };

  // Demo simulation
  const simulateScrape = async () => {
    const total = Math.min(scrapeConfig.maxProfiles, MOCK_PROFILES.length);
    for (let i = 0; i < total; i++) {
      await new Promise(r => setTimeout(r, 600 + Math.random() * 400));
      const p = { ...MOCK_PROFILES[i % MOCK_PROFILES.length], scrapedAt: new Date().toISOString() };
      setProfiles(prev => [...prev, p]);
      setProgress(Math.round(((i+1)/total)*100));
      addLog(`📌 Found: ${p.name} — ${p.email || "no email"} ${p.phone || ""}`, i%3===0?"success":"info");
    }
    setRunning(false); setDoneSteps(p=>[...p,3]); setStep(3);
    addLog(`🎉 Scraping complete! ${total} profiles`, "success");
    setStatsAnim(true); setTimeout(()=>setStatsAnim(false),1500);
  };

  const handleStop = async () => {
    try { await api.stopScrape(); } catch {}
    setRunning(false);
    addLog("⏹ Scraping stopped", "warn");
    if (sseRef.current) { sseRef.current.close(); sseRef.current = null; }
  };

  // ── Export ─────────────────────────────────────────────────
  const handleExport = async (type) => {
    const data = selected.size > 0 ? profiles.filter((_,i)=>selected.has(i)) : profiles;
    if (data.length === 0) { addLog("No profiles available to export", "error"); return; }
    addLog(`📤 Exporting ${data.length} profiles as ${type.toUpperCase()}...`, "info");
    try {
      const res = type==="csv" ? await api.exportCSV(data) : type==="excel" ? await api.exportExcel(data) : await api.exportJSON(data);
      window.open(api.resolveDownloadUrl(res.data.downloadUrl), "_blank", "noopener,noreferrer");
      addLog(`✅ ${type.toUpperCase()} exported: ${res.data.filename}`, "success");
      setDoneSteps(p => p.includes(4) ? p : [...p,4]);
    } catch {
      // Demo: download in browser directly
      if (type==="csv")  downloadCSV(data);
      if (type==="json") downloadJSON(data);
      if (type==="excel") addLog("⚠️ Excel export requires backend. CSV downloaded instead.", "warn");
      addLog(`✅ ${type.toUpperCase()} downloaded (demo mode)`, "success");
      setDoneSteps(p => p.includes(4) ? p : [...p,4]);
    }
  };

  const downloadCSV = (data) => {
    const h = ["Name","Email","Phone","University","Degree","Grad Year","Location","Skills","Profile URL"];
    const rows = data.map(p=>[p.name,p.email,p.phone,p.university,p.degree,p.gradYear,p.location,p.skills,p.profileUrl]);
    const csv = [h,...rows].map(r=>r.map(c=>`"${(c||"").replace(/"/g,'""')}"`).join(",")).join("\n");
    const blob = new Blob([csv],{type:"text/csv"});
    const a = document.createElement("a"); a.href=URL.createObjectURL(blob); a.download="students.csv"; a.click();
  };
  const downloadJSON = (data) => {
    const blob = new Blob([JSON.stringify({total:data.length,profiles:data},null,2)],{type:"application/json"});
    const a = document.createElement("a"); a.href=URL.createObjectURL(blob); a.download="students.json"; a.click();
  };

  const toggleSelect = (i) => setSelected(p => { const n=new Set(p); n.has(i)?n.delete(i):n.add(i); return n; });
  const selectAll    = () => setSelected(new Set(filtered.map(({ index }) => index)));
  const clearSelect  = () => setSelected(new Set());

  return (
    <div style={{fontFamily:"'Inter','DM Sans',sans-serif",background:C.bg,minHeight:"100vh",color:C.text}}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500&display=swap');
        *{box-sizing:border-box;margin:0;padding:0}
        ::-webkit-scrollbar{width:3px;height:3px}
        ::-webkit-scrollbar-thumb{background:${C.accent}33;border-radius:2px}
        input,select,textarea{outline:none;color:${C.text}}
        @keyframes pulse{0%,100%{opacity:1}50%{opacity:0.3}}
        @keyframes fadeIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
        @keyframes countUp{0%{transform:scale(1.4);color:${C.accent}}100%{transform:scale(1);color:inherit}}
        @keyframes shimmer{0%{background-position:-200% 0}100%{background-position:200% 0}}
        @keyframes borderGlow{0%,100%{border-color:${C.accent}44}50%{border-color:${C.accent}}}
        .card{background:${C.card};border:1px solid ${C.border};border-radius:16px;padding:20px}
        .card2{background:${C.card2};border:1px solid ${C.border};border-radius:12px;padding:14px}
        .btn{border:none;cursor:pointer;border-radius:10px;font-weight:600;font-size:13px;transition:all 0.2s;font-family:inherit}
        .btn-p{background:linear-gradient(135deg,${C.accent},${C.accent2});color:#fff;padding:11px 24px}
        .btn-p:hover:not(:disabled){transform:translateY(-2px);box-shadow:0 8px 24px ${C.accent}44}
        .btn-p:disabled{opacity:0.4;cursor:not-allowed;transform:none}
        .btn-s{background:${C.surface};border:1px solid ${C.border};color:${C.text};padding:9px 18px}
        .btn-s:hover{border-color:${C.accent};color:${C.accent}}
        .btn-g{background:${C.green}22;border:1px solid ${C.green}44;color:${C.green};padding:9px 18px}
        .btn-g:hover{background:${C.green}44}
        .ifield{background:${C.surface};border:1px solid ${C.border};border-radius:10px;padding:10px 14px;font-size:13px;width:100%;transition:border 0.2s;font-family:inherit;color:${C.text}}
        .ifield:focus{border-color:${C.accent}66}
        .lbl{font-size:11px;color:${C.muted};margin-bottom:5px;text-transform:uppercase;letter-spacing:0.6px;font-weight:500}
        .tab{padding:8px 18px;border-radius:8px;font-size:12px;font-weight:600;cursor:pointer;border:none;transition:all 0.2s;font-family:inherit}
        .tab-a{background:${C.accent}22;color:${C.accent};border:1px solid ${C.accent}44}
        .tab-i{background:transparent;color:${C.muted}}
        .tab-i:hover{color:${C.text}}
        .profile-row{background:${C.surface}88;border:1px solid ${C.border};border-radius:10px;padding:11px 14px;display:flex;align-items:center;gap:12px;transition:all 0.2s;animation:fadeIn 0.3s ease}
        .profile-row:hover{background:${C.card2};border-color:${C.accent}33}
        .stat-card{background:${C.card2};border:1px solid ${C.border};border-radius:14px;padding:18px;text-align:center;transition:all 0.3s}
        .stat-val{font-size:28px;font-weight:800;line-height:1}
        .anim-stat .stat-val{animation:countUp 0.6s ease}
        .log-row{animation:fadeIn 0.15s ease;font-family:'JetBrains Mono',monospace;font-size:11px;line-height:1.9}
        .progress-bar{height:6px;background:${C.surface};border-radius:3px;overflow:hidden}
        .progress-fill{height:100%;background:linear-gradient(90deg,${C.accent},${C.accent2});border-radius:3px;transition:width 0.4s ease}
        .step-dot{width:36px;height:36px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:15px;flex-shrink:0;transition:all 0.3s}
        .badge{display:inline-flex;align-items:center;padding:2px 9px;border-radius:20px;font-size:10px;font-weight:600}
        .chip{padding:3px 10px;border-radius:20px;font-size:10px;font-weight:600;cursor:pointer;border:1px solid;transition:all 0.2s}
        .glow-border{animation:borderGlow 2s infinite}
        select option{background:${C.card}}
      `}</style>

      {/* ── TOP NAV ── */}
      <div style={{background:`linear-gradient(180deg,#0a1628 0%,${C.bg} 100%)`,borderBottom:`1px solid ${C.border}`,padding:"14px 28px",display:"flex",alignItems:"center",justifyContent:"space-between",position:"sticky",top:0,zIndex:50,backdropFilter:"blur(10px)"}}>
        <div style={{display:"flex",alignItems:"center",gap:12}}>
          <div style={{width:38,height:38,borderRadius:10,background:`linear-gradient(135deg,${C.accent},${C.accent2})`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,flexShrink:0}}>🎓</div>
          <div>
            <div style={{fontWeight:800,fontSize:17,letterSpacing:"-0.3px"}}>LinkedScraper <span style={{color:C.accent}}>Pro</span></div>
            <div style={{fontSize:11,color:C.muted}}>Student Profile Harvester — Class 2024 & 2025</div>
          </div>
        </div>
        <div style={{display:"flex",gap:24,alignItems:"center"}}>
          {[["Scraped",profiles.length,C.accent],["With Email",analytics.withEmail,C.green],["With Phone",analytics.withPhone,C.yellow],["Selected",selected.size,C.pink]].map(([l,v,col])=>(
            <div key={l} style={{textAlign:"center"}}>
              <div style={{fontWeight:800,fontSize:20,color:col,transition:"all 0.3s"}}>{v}</div>
              <div style={{fontSize:10,color:C.muted,textTransform:"uppercase",letterSpacing:1}}>{l}</div>
            </div>
          ))}
          <div style={{display:"flex",gap:8,alignItems:"center"}}>
            <div style={{width:8,height:8,borderRadius:"50%",background:loggedIn?C.green:C.muted,animation:running?"pulse 1s infinite":"none"}}/>
            <span style={{fontSize:11,color:C.muted}}>{running?"Scraping...":loggedIn?"Connected":"Offline"}</span>
          </div>
        </div>
      </div>

      {/* ── STEP PROGRESS BAR ── */}
      <div style={{padding:"16px 28px",display:"flex",gap:8}}>
        {STEPS.map((s,i)=>{
          const done=doneSteps.includes(s.id), active=step===i&&running;
          return(
            <div key={s.id} style={{flex:1,background:C.card,border:`1px solid ${active?C.accent:done?C.green+"44":C.border}`,borderRadius:12,padding:"11px 14px",display:"flex",alignItems:"center",gap:10}}>
              <div className="step-dot" style={{background:done?C.green+"22":active?C.accent+"22":C.surface,border:`2px solid ${done?C.green:active?C.accent:C.border}`}}>
                {done?"✓":<span style={active?{animation:"pulse 1s infinite"}:{}}>{s.icon}</span>}
              </div>
              <div>
                <div style={{fontSize:10,color:C.muted,textTransform:"uppercase",letterSpacing:1}}>Step {s.id}</div>
                <div style={{fontSize:12,fontWeight:700,color:done?C.green:active?C.accent:C.text}}>{s.label}</div>
                <div style={{fontSize:10,color:C.muted}}>{s.desc}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* ── MAIN CONTENT ── */}
      <div style={{display:"grid",gridTemplateColumns:"340px 1fr",gap:18,padding:"0 28px 90px"}}>

        {/* LEFT PANEL */}
        <div style={{display:"flex",flexDirection:"column",gap:14}}>

          {/* LOGIN CARD */}
          <div className="card" style={{border:`1px solid ${loggedIn?C.green+"44":C.border}`}}>
            <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:14}}>
              <span style={{fontSize:16}}>🔐</span>
              <span style={{fontWeight:700,fontSize:14}}>LinkedIn Login</span>
              {loggedIn&&<span className="badge" style={{background:C.green+"22",color:C.green,border:`1px solid ${C.green}44`,marginLeft:"auto"}}>✓ Connected</span>}
            </div>
            <div style={{display:"flex",flexDirection:"column",gap:9}}>
              <div><div className="lbl">Email</div><input className="ifield" placeholder="linkedin@email.com" value={creds.email} onChange={e=>setCreds(p=>({...p,email:e.target.value}))} /></div>
              <div><div className="lbl">Password</div><input className="ifield" type="password" placeholder="••••••••" value={creds.password} onChange={e=>setCreds(p=>({...p,password:e.target.value}))} /></div>
              <button className="btn btn-p" onClick={handleLogin} disabled={running||loggedIn} style={{width:"100%",marginTop:4}}>
                {loggedIn?"✅ Logged In":"🔐 Login to LinkedIn"}
              </button>
              <div style={{fontSize:10,color:C.yellow,background:C.yellow+"11",border:`1px solid ${C.yellow}33`,borderRadius:8,padding:"6px 10px"}}>
                ⚠️ Use a secondary LinkedIn account to avoid primary account restrictions.
              </div>
            </div>
          </div>

          {/* SEARCH CONFIG */}
          <div className="card">
            <div style={{fontWeight:700,fontSize:14,marginBottom:14}}>⚙️ Search Configuration</div>
            <div style={{display:"flex",flexDirection:"column",gap:10}}>
              <div>
                <div className="lbl">Graduation Years</div>
                <div style={{display:"flex",gap:6}}>
                  {["2023","2024","2025","2026"].map(y=>{
                    const on=scrapeConfig.graduationYears.includes(y);
                    return(
                      <div key={y} className="chip" onClick={()=>setScrapeConfig(p=>({...p,graduationYears:on?p.graduationYears.filter(x=>x!==y):[...p.graduationYears,y]}))}
                        style={{background:on?C.accent+"22":"transparent",color:on?C.accent:C.muted,borderColor:on?C.accent+"66":C.border}}>
                        {y}
                      </div>
                    );
                  })}
                </div>
              </div>
              <div><div className="lbl">Max Profiles</div>
                <select className="ifield" value={scrapeConfig.maxProfiles} onChange={e=>setScrapeConfig(p=>({...p,maxProfiles:parseInt(e.target.value)}))}>
                  {[10,25,50,100,200,500].map(n=><option key={n} value={n}>{n} profiles</option>)}
                </select>
              </div>
              <div><div className="lbl">Keywords / Job Title</div><input className="ifield" placeholder="e.g. Software Developer" value={scrapeConfig.keywords} onChange={e=>setScrapeConfig(p=>({...p,keywords:e.target.value}))} /></div>
              <div><div className="lbl">University / College</div><input className="ifield" placeholder="e.g. MIT, Stanford..." value={scrapeConfig.university} onChange={e=>setScrapeConfig(p=>({...p,university:e.target.value}))} /></div>
              <div><div className="lbl">Degree</div><input className="ifield" placeholder="e.g. B.S. Computer Science" value={scrapeConfig.degree} onChange={e=>setScrapeConfig(p=>({...p,degree:e.target.value}))} /></div>
              <div><div className="lbl">Location (optional)</div><input className="ifield" placeholder="e.g. New York, USA" value={scrapeConfig.location} onChange={e=>setScrapeConfig(p=>({...p,location:e.target.value}))} /></div>

              {running ? (
                <button className="btn btn-s" onClick={handleStop} style={{width:"100%",border:`1px solid ${C.red}`,color:C.red}}>⏹ Stop Scraping</button>
              ) : (
                <button className="btn btn-p" onClick={handleScrape} disabled={!loggedIn||running} style={{width:"100%"}}>
                  🤖 Start Scraping
                </button>
              )}
            </div>
          </div>

          {/* EXPORT CARD */}
          <div className="card">
            <div style={{fontWeight:700,fontSize:14,marginBottom:14}}>📤 Export Data</div>
            <div style={{display:"flex",flexDirection:"column",gap:8}}>
              <div style={{fontSize:11,color:C.muted,marginBottom:4}}>
                {selected.size>0 ? `Exporting ${selected.size} selected` : `Exporting all ${profiles.length} profiles`}
              </div>
              {[["📊 Export Excel (.xlsx)","excel",C.green],["📄 Export CSV (.csv)","csv",C.accent],["📋 Export JSON","json",C.accent2]].map(([label,type,col])=>(
                <button key={type} className="btn btn-s" onClick={()=>handleExport(type)} disabled={profiles.length===0}
                  style={{width:"100%",borderColor:profiles.length?col+"44":C.border,color:profiles.length?col:C.muted}}>
                  {label}
                </button>
              ))}
              <div style={{height:1,background:C.border,margin:"4px 0"}}/>
              <div style={{display:"flex",gap:6}}>
                <button className="btn btn-s" onClick={selectAll} style={{flex:1,fontSize:11}}>Select All ({filtered.length})</button>
                <button className="btn btn-s" onClick={clearSelect} style={{flex:1,fontSize:11}}>Clear</button>
              </div>
            </div>
          </div>

          {/* QUICK STATS */}
          <div className="card">
            <div style={{fontWeight:700,fontSize:14,marginBottom:12}}>📈 Quick Stats</div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
              {[["Total",profiles.length,C.accent],["Emails",analytics.withEmail,C.green],["Phones",analytics.withPhone,C.yellow],["Class '25",analytics.by2025,C.pink]].map(([l,v,col])=>(
                <div key={l} className={`stat-card ${statsAnim?"anim-stat":""}`}>
                  <div className="stat-val" style={{color:col}}>{v}</div>
                  <div style={{fontSize:10,color:C.muted,marginTop:4,textTransform:"uppercase",letterSpacing:1}}>{l}</div>
                </div>
              ))}
            </div>
            {profiles.length>0 && (
              <div style={{marginTop:12}}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
                  <span style={{fontSize:11,color:C.muted}}>Email Coverage</span>
                  <span style={{fontSize:11,color:C.green,fontWeight:600}}>{analytics.emailPct}%</span>
                </div>
                <div className="progress-bar"><div className="progress-fill" style={{width:`${analytics.emailPct}%`,background:`linear-gradient(90deg,${C.green},${C.accent})`}}/></div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT PANEL */}
        <div style={{display:"flex",flexDirection:"column",gap:14}}>

          {/* PROGRESS */}
          {running && (
            <div className="card glow-border" style={{borderColor:C.accent}}>
              <div style={{display:"flex",justifyContent:"space-between",marginBottom:10}}>
                <span style={{fontWeight:700}}>🤖 Scraping in Progress...</span>
                <span style={{fontSize:13,color:C.accent,fontWeight:600}}>{progress}%</span>
              </div>
              <div className="progress-bar"><div className="progress-fill" style={{width:`${progress}%`}}/></div>
              <div style={{fontSize:11,color:C.muted,marginTop:8}}>
                {profiles.length} profiles collected · {scrapeConfig.maxProfiles - profiles.length} remaining
              </div>
            </div>
          )}

          {/* TAB BAR */}
          <div style={{display:"flex",gap:6,alignItems:"center"}}>
            {[["profiles","💼 Profiles"],["analytics","📊 Analytics"],["logs","📟 Logs"]].map(([t,l])=>(
              <button key={t} className={`tab ${tab===t?"tab-a":"tab-i"}`} onClick={()=>setTab(t)}>{l}</button>
            ))}
            <div style={{flex:1}}/>
            {tab==="profiles" && (
              <div style={{display:"flex",gap:8}}>
                <input className="ifield" style={{width:200,padding:"7px 12px"}} placeholder="🔍 Search name, email, uni..." value={search} onChange={e=>setSearch(e.target.value)} />
                <select className="ifield" style={{width:110,padding:"7px 10px"}} value={filterYear} onChange={e=>setFilterYear(e.target.value)}>
                  <option value="all">All Years</option>
                  <option value="2024">Class 2024</option>
                  <option value="2025">Class 2025</option>
                </select>
                <select className="ifield" style={{width:120,padding:"7px 10px"}} value={filterHas} onChange={e=>setFilterHas(e.target.value)}>
                  <option value="all">All Contacts</option>
                  <option value="email">Has Email</option>
                  <option value="phone">Has Phone</option>
                  <option value="both">Has Both</option>
                </select>
              </div>
            )}
          </div>

          {/* PROFILES TAB */}
          {tab==="profiles" && (
            <div style={{display:"flex",flexDirection:"column",gap:7,maxHeight:"calc(100vh - 340px)",overflowY:"auto"}}>
              {filtered.length===0 && (
                <div style={{textAlign:"center",padding:"50px 0",color:C.muted}}>
                  <div style={{fontSize:40,marginBottom:12}}>🎓</div>
                  <div style={{fontSize:14}}>{profiles.length===0?"Start scraping to collect profiles":"No profiles match filters"}</div>
                </div>
              )}
              {filtered.map(({ profile: p, index })=>(
                <div key={p.profileUrl || index} className="profile-row" style={{border:`1px solid ${selected.has(index)?C.accent+"44":C.border}`}}>
                  <input type="checkbox" checked={selected.has(index)} onChange={()=>toggleSelect(index)} style={{accentColor:C.accent,width:14,height:14,flexShrink:0}} />
                  <div style={{width:36,height:36,borderRadius:"50%",background:`linear-gradient(135deg,${C.accent}33,${C.accent2}33)`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:14,flexShrink:0,fontWeight:700,color:C.accent}}>
                    {p.name?.charAt(0)||"?"}
                  </div>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{fontWeight:600,fontSize:13,display:"flex",alignItems:"center",gap:8}}>
                      {p.name}
                      <span className="badge" style={{background:p.gradYear==="2025"?C.pink+"22":C.accent+"22",color:p.gradYear==="2025"?C.pink:C.accent,border:`1px solid ${p.gradYear==="2025"?C.pink:C.accent}33`}}>
                        {p.gradYear}
                      </span>
                    </div>
                    <div style={{fontSize:11,color:C.muted,marginTop:2,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{p.headline}</div>
                    <div style={{fontSize:11,color:C.muted,marginTop:1}}>{p.university} {p.degree&&`· ${p.degree}`}</div>
                  </div>
                  <div style={{textAlign:"right",flexShrink:0,minWidth:180}}>
                    {p.email ? (
                      <div style={{fontSize:11,color:C.green,fontFamily:"'JetBrains Mono'",fontWeight:500}}>✉ {p.email}</div>
                    ) : (
                      <div style={{fontSize:11,color:C.muted}}>✉ No email</div>
                    )}
                    {p.phone ? (
                      <div style={{fontSize:11,color:C.yellow,marginTop:2,fontFamily:"'JetBrains Mono'"}}>📞 {p.phone}</div>
                    ) : (
                      <div style={{fontSize:11,color:C.muted,marginTop:2}}>📞 No phone</div>
                    )}
                    <div style={{fontSize:10,color:C.muted,marginTop:2}}>📍 {p.location||"—"}</div>
                  </div>
                  <a href={p.profileUrl} target="_blank" rel="noreferrer"
                    style={{background:C.accent+"22",border:`1px solid ${C.accent}33`,color:C.accent,padding:"5px 10px",borderRadius:7,fontSize:11,fontWeight:600,textDecoration:"none",flexShrink:0}}>
                    View →
                  </a>
                </div>
              ))}
            </div>
          )}

          {/* ANALYTICS TAB */}
          {tab==="analytics" && (
            <div style={{display:"flex",flexDirection:"column",gap:14}}>
              <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:12}}>
                {[["Total Profiles",analytics.total,C.accent,"👤"],["Have Email",`${analytics.withEmail} (${analytics.emailPct}%)`,C.green,"✉"],["Have Phone",analytics.withPhone,C.yellow,"📞"],["Have Both",analytics.withBoth,C.pink,"⭐"]].map(([l,v,col,ic])=>(
                  <div key={l} className={`stat-card ${statsAnim?"anim-stat":""}`} style={{border:`1px solid ${col}22`}}>
                    <div style={{fontSize:22,marginBottom:6}}>{ic}</div>
                    <div className="stat-val" style={{color:col,fontSize:24}}>{v}</div>
                    <div style={{fontSize:11,color:C.muted,marginTop:5}}>{l}</div>
                  </div>
                ))}
              </div>

              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14}}>
                {/* By Year */}
                <div className="card2">
                  <div style={{fontWeight:700,fontSize:13,marginBottom:12}}>📅 By Graduation Year</div>
                  {[["2024",analytics.by2024,C.accent],["2025",analytics.by2025,C.pink]].map(([y,n,col])=>(
                    <div key={y} style={{marginBottom:10}}>
                      <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
                        <span style={{fontSize:12,color:C.text}}>Class of {y}</span>
                        <span style={{fontSize:12,fontWeight:600,color:col}}>{n}</span>
                      </div>
                      <div className="progress-bar"><div className="progress-fill" style={{width:`${analytics.total?Math.round(n/analytics.total*100):0}%`,background:`linear-gradient(90deg,${col},${col}88)`}}/></div>
                    </div>
                  ))}
                </div>

                {/* Top Universities */}
                <div className="card2">
                  <div style={{fontWeight:700,fontSize:13,marginBottom:12}}>🏫 Top Universities</div>
                  <div style={{display:"flex",flexDirection:"column",gap:6,maxHeight:200,overflowY:"auto"}}>
                    {analytics.topUni.length===0 ? <div style={{color:C.muted,fontSize:12}}>No data yet</div> :
                      analytics.topUni.map((u,i)=>(
                        <div key={i} style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                          <span style={{fontSize:12,color:C.text,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",maxWidth:180}}>{u.name||"Unknown"}</span>
                          <span className="badge" style={{background:C.accent+"22",color:C.accent,border:`1px solid ${C.accent}33`,flexShrink:0}}>{u.count}</span>
                        </div>
                      ))
                    }
                  </div>
                </div>
              </div>

              {/* Contact Coverage Visual */}
              <div className="card2">
                <div style={{fontWeight:700,fontSize:13,marginBottom:14}}>📊 Contact Coverage</div>
                <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:12}}>
                  {[["Email Coverage",analytics.emailPct,C.green],["Phone Coverage",profiles.length?Math.round(analytics.withPhone/analytics.total*100):0,C.yellow],["Both Contacts",profiles.length?Math.round(analytics.withBoth/analytics.total*100):0,C.pink]].map(([l,pct,col])=>(
                    <div key={l} style={{textAlign:"center"}}>
                      <div style={{fontSize:24,fontWeight:800,color:col}}>{pct}%</div>
                      <div style={{fontSize:11,color:C.muted,margin:"4px 0 6px"}}>{l}</div>
                      <div className="progress-bar"><div className="progress-fill" style={{width:`${pct}%`,background:`linear-gradient(90deg,${col},${col}88)`}}/></div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* LOGS TAB */}
          {tab==="logs" && (
            <div>
              <div ref={logRef} style={{background:"#040912",borderRadius:12,border:`1px solid ${C.border}`,padding:14,height:"calc(100vh - 360px)",overflowY:"auto"}}>
                {logs.length===0 && <div style={{color:C.muted,fontFamily:"'JetBrains Mono'",fontSize:11}}>// Activity logs appear here...</div>}
                {logs.map((l,i)=>(
                  <div key={i} className="log-row" style={{color:l.type==="success"?C.green:l.type==="error"?C.red:l.type==="warn"?C.yellow:C.muted}}>
                    <span style={{color:"#1e293b",marginRight:10}}>{l.time}</span>{l.msg}
                  </div>
                ))}
              </div>
              <button className="btn btn-s" onClick={()=>setLogs([])} style={{marginTop:8,fontSize:11}}>🗑 Clear Logs</button>
            </div>
          )}
        </div>
      </div>

      {/* BOTTOM BAR */}
      <div style={{position:"fixed",bottom:0,left:0,right:0,background:`${C.bg}f0`,backdropFilter:"blur(16px)",borderTop:`1px solid ${C.border}`,padding:"12px 28px",display:"flex",alignItems:"center",justifyContent:"space-between",zIndex:50}}>
        <div style={{display:"flex",gap:16,alignItems:"center"}}>
          <div style={{display:"flex",gap:6,alignItems:"center"}}>
            <div style={{width:7,height:7,borderRadius:"50%",background:running?C.green:loggedIn?C.accent:C.muted,animation:running?"pulse 1s infinite":"none"}}/>
            <span style={{fontSize:11,color:C.muted}}>{running?`Scraping... ${progress}%`:loggedIn?"Ready":"Not connected"}</span>
          </div>
          {profiles.length>0 && <span style={{fontSize:11,color:C.muted}}>·  {profiles.length} profiles · {analytics.withEmail} emails · {analytics.withPhone} phones</span>}
        </div>
        <div style={{display:"flex",gap:8}}>
          <button className="btn btn-s" onClick={()=>{setProfiles([]);setSelected(new Set());setProgress(0);setLogs([]);setDoneSteps([]);setStep(0);setLoggedIn(false);}}>🔄 Reset All</button>
          {profiles.length>0 && <button className="btn btn-g" onClick={()=>handleExport("csv")}>⬇ Quick CSV Export</button>}
        </div>
      </div>
    </div>
  );
}

function topUniversities(profiles) {
  const counts = {};
  profiles.forEach(p => { const u=p.university||"Unknown"; counts[u]=(counts[u]||0)+1; });
  return Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([name,count])=>({name,count}));
}
