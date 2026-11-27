import { useEffect, useMemo, useState } from 'react'
import { Scatter } from 'react-chartjs-2'
import {
  Chart as ChartJS, LinearScale, PointElement, LineElement, Tooltip, Legend,
  Title, CategoryScale
} from 'chart.js'
ChartJS.register(LinearScale, PointElement, LineElement, Tooltip, Legend, Title, CategoryScale)

type SleepLog = { date: string; bedtime: string; wake: string; duration: number; quality: number }
type StudyLog = { date: string; hours: number; subject: string; focus: number }
type CaffeineLog = { id: string; date: string; time: string; amount: number; drink: string }
const KEY = 'dreamlog-v1'
const today = new Date()
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
const dateOffset = (n: number) => { const d = new Date(); d.setDate(d.getDate()+n); return iso(d) }
const round = (n: number, digits=1) => Number(n.toFixed(digits))
const sleepDuration = (bed: string, wake: string) => {
  const [bh,bm] = bed.split(':').map(Number), [wh,wm] = wake.split(':').map(Number)
  let mins = wh*60+wm-(bh*60+bm)
  if (mins <= 0) mins += 1440
  return round(mins/60, 2)
}
function seedData() {
  const sleeps: SleepLog[] = [], studies: StudyLog[] = []
  for (let i=20; i>=0; i--) {
    const d = new Date(); d.setDate(d.getDate()-i)
    const date = iso(d)
    const duration = [5.2,6.1,7.4,8.1,6.7,7.8,5.8,8.3,7.2,6.4,8.0,7.6,5.5,7.9,8.2,6.8,7.5,8.4,6.2,7.7,8.0][20-i]
    const start = 22*60+45 + ((i*13)%75)
    const bedH = Math.floor(start/60)%24, bedM = start%60
    const wakeMins = (start + duration*60) % 1440
    const fmt = (m:number) => `${String(Math.floor(m/60)%24).padStart(2,'0')}:${String(Math.round(m%60)).padStart(2,'0')}`
    sleeps.push({date, bedtime: fmt(bedH*60+bedM), wake: fmt(wakeMins), duration, quality: Math.min(5,Math.max(2,Math.round(duration/1.7)))})
    studies.push({date, hours: round(2.5 + ((i*7)%35)/10,1), subject: ['Mathematics','Programming','Physics','Communication'][i%4], focus: Math.min(5,Math.max(1,Math.round(1.1+duration*0.48+((i%3)-1)*0.35)))})
  }
  return {sleeps, studies, caffeine: [] as CaffeineLog[]}
}
function pearson(xs:number[], ys:number[]) {
  const n=Math.min(xs.length,ys.length)
  if(n<2) return null
  const mx=xs.reduce((a,b)=>a+b,0)/n, my=ys.reduce((a,b)=>a+b,0)/n
  const numerator=xs.reduce((s,x,i)=>s+(x-mx)*(ys[i]-my),0)
  const dx=Math.sqrt(xs.reduce((s,x)=>s+(x-mx)**2,0)), dy=Math.sqrt(ys.reduce((s,y)=>s+(y-my)**2,0))
  return dx===0||dy===0 ? null : numerator/(dx*dy)
}
function regression(xs:number[],ys:number[]) {
  const n=Math.min(xs.length,ys.length)
  if(n<2) return null
  const mx=xs.reduce((a,b)=>a+b,0)/n, my=ys.reduce((a,b)=>a+b,0)/n
  const denom=xs.reduce((s,x)=>s+(x-mx)**2,0)
  if(!denom) return null
  const slope=xs.reduce((s,x,i)=>s+(x-mx)*(ys[i]-my),0)/denom
  return {slope, intercept:my-slope*mx}
}
function App() {
  const [data,setData] = useState(() => {
    try { const saved=localStorage.getItem(KEY); return saved ? JSON.parse(saved) : seedData() }
    catch { return seedData() }
  })
  const [tab,setTab] = useState('Overview')
  const [sleepForm,setSleepForm] = useState({date:iso(today),bedtime:'23:00',wake:'07:00',quality:4})
  const [studyForm,setStudyForm] = useState({date:iso(today),hours:'3',subject:'Programming',focus:4})
  const [cafForm,setCafForm] = useState({date:iso(today),time:'16:00',amount:'80',drink:'Coffee'})
  const [notice,setNotice] = useState('')
  useEffect(()=>{localStorage.setItem(KEY,JSON.stringify(data))},[data])
  const pairs = useMemo(()=>data.sleeps.map((s:SleepLog)=>({sleep:s,study:data.studies.find((x:StudyLog)=>x.date===s.date)})).filter((p:any)=>p.study),[data])
  const xs = pairs.map((p:any)=>p.sleep.duration), ys = pairs.map((p:any)=>p.study.focus)
  const r = pearson(xs,ys), fit = regression(xs,ys)
  const avgSleep = data.sleeps.length ? data.sleeps.reduce((s:number,x:SleepLog)=>s+x.duration,0)/data.sleeps.length : 0
  const avgFocus = data.studies.length ? data.studies.reduce((s:number,x:StudyLog)=>s+x.focus,0)/data.studies.length : 0
  const last7 = data.sleeps.slice(-7)
  const debt = round(last7.reduce((s:number,x:SleepLog)=>s+Math.max(0,8-x.duration),0),1)
  const good = pairs.filter((p:any)=>p.sleep.duration>=7.5)
  const lower = pairs.filter((p:any)=>p.sleep.duration<7.5)
  const focusLift = lower.length && good.length ? Math.round((good.reduce((s:number,p:any)=>s+p.study.focus,0)/good.length)/(lower.reduce((s:number,p:any)=>s+p.study.focus,0)/lower.length)*100-100) : null
  const chartData = {
    datasets: [
      {label:'Daily focus rating',data:pairs.map((p:any)=>({x:p.sleep.duration,y:p.study.focus})),backgroundColor:'#65d6c4',pointRadius:5},
      ...(fit ? [{label:'Linear trendline',type:'line' as const,data:[{x:Math.min(...xs,4),y:fit.intercept+fit.slope*Math.min(...xs,4)},{x:Math.max(...xs,10),y:fit.intercept+fit.slope*Math.max(...xs,10)}],borderColor:'#f5b95f',borderWidth:2,pointRadius:0,tension:0}] : [])
    ]
  }
  const chartOptions:any = {responsive:true,maintainAspectRatio:false,plugins:{legend:{labels:{color:'#aab4ca'}},tooltip:{callbacks:{label:(c:any)=>`${c.parsed.x} hours sleep · focus ${c.parsed.y}/5`}}},scales:{x:{type:'linear',title:{display:true,text:'Sleep duration (hours)',color:'#aab4ca'},ticks:{color:'#aab4ca'},grid:{color:'#26314a'}},y:{min:1,max:5,title:{display:true,text:'Study focus (1–5)',color:'#aab4ca'},ticks:{stepSize:1,color:'#aab4ca'},grid:{color:'#26314a'}}}}
  const addSleep = (e:React.FormEvent) => {
    e.preventDefault()
    const duration=sleepDuration(sleepForm.bedtime,sleepForm.wake)
    setData((old:any)=>({...old,sleeps:[...old.sleeps.filter((x:SleepLog)=>x.date!==sleepForm.date),{...sleepForm,duration}].sort((a:SleepLog,b:SleepLog)=>a.date.localeCompare(b.date))}))
    setNotice(`Sleep saved: ${duration} hours.`)
  }
  const addStudy = (e:React.FormEvent) => {
    e.preventDefault()
    const hours=Number(studyForm.hours)
    if(!Number.isFinite(hours)||hours<0||hours>24){setNotice('Enter study hours between 0 and 24.');return}
    setData((old:any)=>({...old,studies:[...old.studies.filter((x:StudyLog)=>x.date!==studyForm.date),{...studyForm,hours}].sort((a:StudyLog,b:StudyLog)=>a.date.localeCompare(b.date))}))
    setNotice('Study session saved.')
  }
  const addCaffeine = (e:React.FormEvent) => {
    e.preventDefault()
    const amount=Number(cafForm.amount)
    if(amount<0||amount>1000){setNotice('Enter caffeine between 0 and 1000 mg.');return}
    setData((old:any)=>({...old,caffeine:[...old.caffeine,{...cafForm,amount,id:crypto.randomUUID()}]}))
    setNotice('Caffeine intake saved.')
  }
  const downloadCSV = () => {
    const rows=[['Date','Sleep hours','Sleep quality','Study hours','Subject','Focus'],...pairs.map((p:any)=>[p.sleep.date,p.sleep.duration,p.sleep.quality,p.study.hours,p.study.subject,p.study.focus])]
    const csv=rows.map(r=>r.map(v=>`"${String(v).replaceAll('"','""')}"`).join(',')).join('\n')
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='dreamlog-data.csv';a.click();URL.revokeObjectURL(a.href)
  }
  const reset = () => { if(confirm('Restore the original 21-day demo dataset? Your current entries will be replaced.')) {setData(seedData());setNotice('Demo data restored.')} }
  const nav=['Overview','Sleep & Study Log','Insights','Caffeine','Exam Planner']
  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-icon">☾</div><div><b>DreamLog</b><small>SNOOZESCIENCE</small></div></div>
      <div className="side-label">WORKSPACE</div>
      {nav.map(n=><button key={n} className={`nav-item ${tab===n?'active':''}`} onClick={()=>{setTab(n);setNotice('')}}><span>{({'Overview':'◫','Sleep & Study Log':'＋','Insights':'⌁','Caffeine':'☕','Exam Planner':'▦'} as any)[n]}</span>{n}</button>)}
      <div className="sidebar-bottom"><div className="moon">✦</div><b>Small habits.<br/>Sharper days.</b><p>Track your rest. Understand your focus. Build a healthier study rhythm.</p><span className="local-tag">● SAVED ON THIS DEVICE</span></div>
    </aside>
    <main className="main">
      <header className="topbar"><div><span className="eyebrow">STUDENT WELLNESS / ANALYTICS</span><h1>{tab}</h1></div><div className="date-chip">◷ &nbsp;{new Date().toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric',year:'numeric'})}</div></header>
      {notice&&<div className="notice" role="status">{notice}<button onClick={()=>setNotice('')}>×</button></div>}
      {tab==='Overview'&&<>
        <section className="welcome"><div><span className="eyebrow light">YOUR PERSONAL SLEEP + STUDY DASHBOARD</span><h2>Good habits start<br/>with <em>good rest.</em></h2><p>Discover how your sleep routine connects to your daily study focus.</p><button className="primary" onClick={()=>setTab('Sleep & Study Log')}>＋ Add today's log</button></div><div className="orb"><div className="orb-moon">☾</div><div className="orb-caption">REST WELL<br/><b>RISE READY</b></div></div></section>
        <div className="stats-grid">
          <Stat label="AVERAGE SLEEP" value={`${round(avgSleep,1)}h`} sub="Across recorded nights" icon="☾"/>
          <Stat label="AVERAGE FOCUS" value={`${round(avgFocus,1)}/5`} sub="Daily study rating" icon="◎"/>
          <Stat label="WEEKLY SLEEP DEBT" value={`${debt}h`} sub="Against 8h nightly target" icon="⌁"/>
          <Stat label="PEARSON CORRELATION" value={r===null?'—':`${r>=0?'+':''}${r.toFixed(2)}`} sub={pairs.length<7?'Need 7+ paired days':r===null?'Not enough variation':r>=.5?'Strong positive relationship':r>=.2?'Moderate positive relationship':r<=-.5?'Strong negative relationship':'Weak or no clear relationship'} icon="↗"/>
        </div>
        <div className="content-grid"><section className="panel chart-panel"><PanelHead title="Sleep vs. study focus" subtitle="Each point represents one day of paired data."/><div className="chart-wrap"><Scatter data={chartData as any} options={chartOptions}/></div><div className="chart-foot"><span><i className="dot teal"/> Daily focus</span><span><i className="dot amber"/> Linear trendline</span><span className="muted">{pairs.length} paired days</span></div></section><section className="panel"><PanelHead title="This week's sleep" subtitle="Hours slept vs. 8-hour goal"/><div className="week-list">{last7.map((s:SleepLog)=><div className="week-row" key={s.date}><span>{new Date(s.date+'T12:00:00').toLocaleDateString(undefined,{weekday:'short'})}</span><div className="bar-bg"><div className="bar-fill" style={{width:`${Math.min(100,s.duration/8*100)}%`}}/></div><b>{s.duration.toFixed(1)}h</b></div>)}</div><div className="goal-note"><span>◎</span><div><b>{debt===0?'Goal achieved!':`${debt} hours sleep debt`}</b><small>Weekly target: 56 hours</small></div></div></section></div>
        <section className="panel insight-strip"><div className="insight-symbol">✧</div><div><span className="eyebrow">A QUICK OBSERVATION</span><h3>{focusLift===null?'Keep logging to unlock your personal insight.':focusLift>=0?`Your ${focusLift}% focus difference is worth exploring.`:`Your recent data shows a ${Math.abs(focusLift)}% lower focus average after 7.5+ hours.`}</h3><p>{focusLift===null?'Record at least a few days of sleep and study data to compare patterns.':`This compares ${good.length} days with 7.5+ hours of sleep against ${lower.length} days below 7.5 hours. It is an association in your logs, not proof that sleep alone caused the difference.`}</p></div></section>
      </>}
      {tab==='Sleep & Study Log'&&<div className="form-grid"><section className="panel"><PanelHead title="Nightly sleep logger" subtitle="Record when you went to bed and woke up."/><form onSubmit={addSleep} className="form"><Field label="Date"><input type="date" value={sleepForm.date} onChange={e=>setSleepForm({...sleepForm,date:e.target.value})} required/></Field><div className="two-fields"><Field label="Bedtime"><input type="time" value={sleepForm.bedtime} onChange={e=>setSleepForm({...sleepForm,bedtime:e.target.value})} required/></Field><Field label="Wake time"><input type="time" value={sleepForm.wake} onChange={e=>setSleepForm({...sleepForm,wake:e.target.value})} required/></Field></div><Field label="Sleep quality"><Stars value={sleepForm.quality} onChange={v=>setSleepForm({...sleepForm,quality:v})}/></Field><div className="calculated">Calculated sleep duration <b>{sleepDuration(sleepForm.bedtime,sleepForm.wake).toFixed(2)} hours</b></div><button className="primary" type="submit">Save sleep log</button></form></section><section className="panel"><PanelHead title="Study productivity tracker" subtitle="Log your learning and how focused you felt."/><form onSubmit={addStudy} className="form"><Field label="Date"><input type="date" value={studyForm.date} onChange={e=>setStudyForm({...studyForm,date:e.target.value})} required/></Field><Field label="Subject studied"><input value={studyForm.subject} onChange={e=>setStudyForm({...studyForm,subject:e.target.value})} placeholder="e.g. Mathematics" required maxLength={50}/></Field><Field label="Study hours"><input type="number" min="0" max="24" step=".25" value={studyForm.hours} onChange={e=>setStudyForm({...studyForm,hours:e.target.value})} required/></Field><Field label="Focus rating"><Stars value={studyForm.focus} onChange={v=>setStudyForm({...studyForm,focus:v})}/></Field><button className="primary" type="submit">Save study log</button></form></section><section className="panel table-panel"><PanelHead title="Recent sleep records" subtitle="Your latest saved entries."/><div className="table-scroll"><table><thead><tr><th>DATE</th><th>BED → WAKE</th><th>DURATION</th><th>QUALITY</th></tr></thead><tbody>{[...data.sleeps].reverse().slice(0,10).map((s:SleepLog)=><tr key={s.date}><td>{s.date}</td><td>{s.bedtime} → {s.wake}</td><td>{s.duration.toFixed(1)}h</td><td>{'★'.repeat(s.quality)}<span className="dim">{'★'.repeat(5-s.quality)}</span></td></tr>)}</tbody></table></div></section><section className="panel table-panel"><PanelHead title="Recent study records" subtitle="Daily subjects, hours and focus."/><div className="table-scroll"><table><thead><tr><th>DATE</th><th>SUBJECT</th><th>HOURS</th><th>FOCUS</th></tr></thead><tbody>{[...data.studies].reverse().slice(0,10).map((s:StudyLog)=><tr key={s.date}><td>{s.date}</td><td>{s.subject}</td><td>{s.hours}h</td><td>{s.focus}/5</td></tr>)}</tbody></table></div></section></div>}
      {tab==='Insights'&&<><div className="stats-grid"><Stat label="PAIRED DAYS" value={String(pairs.length)} sub="Days with sleep + focus data" icon="▤"/><Stat label="CORRELATION (r)" value={r===null?'—':r.toFixed(3)} sub="Pearson coefficient" icon="↗"/><Stat label="SLOPE" value={fit?fit.slope.toFixed(2):'—'} sub="Focus points per sleep hour" icon="⌁"/><Stat label="WEEKLY DEBT" value={`${debt}h`} sub="Last 7 recorded nights" icon="☾"/></div><section className="panel chart-panel large-chart"><PanelHead title="Sleep duration and study focus" subtitle="Pearson correlation and ordinary least-squares trendline."/><div className="chart-wrap"><Scatter data={chartData as any} options={chartOptions}/></div></section><div className="content-grid"><section className="panel"><PanelHead title="How to read your correlation" subtitle="Pearson's r ranges from −1 to +1."/><div className="correlation-scale"><div><b>+1.0</b><span>Perfect positive</span></div><div><b>0</b><span>No linear relationship</span></div><div><b>−1.0</b><span>Perfect negative</span></div></div><p className="small-copy">A positive value means higher sleep duration tends to occur alongside higher focus ratings in your paired records. Correlation does not prove causation. Small samples can be unstable.</p><div className="confidence">{pairs.length<7?'Needs at least 7 days of paired logs for a more useful pattern.':'You have at least 7 paired days. Continue logging to improve the reliability of your personal trend.'}</div></section><section className="panel"><PanelHead title="Weekly optimization insights" subtitle="Evidence from your own logged data."/><ul className="insight-list"><li><b>{round(avgSleep,1)} hours</b><span>Average sleep across all logged nights.</span></li><li><b>{debt} hours</b><span>Sleep shortfall in the latest seven recorded nights compared with an 8-hour target.</span></li><li><b>{good.length} vs {lower.length} days</b><span>Paired days at or above 7.5 hours compared with below 7.5 hours.</span></li><li><b>{r===null?'Not available':r.toFixed(2)}</b><span>Pearson correlation coefficient between sleep duration and focus rating.</span></li></ul></section></div></>}
      {tab==='Caffeine'&&<div className="form-grid"><section className="panel"><PanelHead title="Caffeine intake logger" subtitle="Track estimated caffeine in milligrams."/><form className="form" onSubmit={addCaffeine}><Field label="Date"><input type="date" value={cafForm.date} onChange={e=>setCafForm({...cafForm,date:e.target.value})}/></Field><Field label="Drink"><select value={cafForm.drink} onChange={e=>setCafForm({...cafForm,drink:e.target.value})}><option>Coffee</option><option>Tea</option><option>Energy drink</option><option>Cola</option><option>Other</option></select></Field><div className="two-fields"><Field label="Time consumed"><input type="time" value={cafForm.time} onChange={e=>setCafForm({...cafForm,time:e.target.value})}/></Field><Field label="Caffeine (mg)"><input type="number" min="0" max="1000" value={cafForm.amount} onChange={e=>setCafForm({...cafForm,amount:e.target.value})}/></Field></div><button className="primary">Save caffeine entry</button></form><p className="small-copy">Caffeine content varies by drink size and preparation. Enter an estimate from the product label where possible.</p></section><section className="panel"><PanelHead title="Estimated caffeine remaining" subtitle="Uses a simplified 5-hour half-life estimate."/><div className="caf-list">{data.caffeine.length===0?<p className="empty">No caffeine entries yet. Add a drink to see the estimate.</p>:data.caffeine.slice().reverse().map((c:CaffeineLog)=>{const hours=Math.max(0,(Date.now()-new Date(`${c.date}T${c.time}`).getTime())/3600000);const remaining=round(c.amount*Math.pow(.5,hours/5),1);return <div className="caf-entry" key={c.id}><div><b>{c.drink} · {c.amount} mg</b><small>{c.date} at {c.time}</small></div><strong>{remaining} mg <small>estimated now</small></strong></div>})}</div><div className="confidence">Illustrative estimate only: caffeine metabolism differs between people. This is not medical advice or a guarantee of sleep impact.</div></section></div>}
      {tab==='Exam Planner'&&<ExamPlanner/>}
      <footer className="footer"><span>☾ DREAMLOG · SNOOZESCIENCE SPRINT</span><div><button onClick={downloadCSV}>Export CSV</button><button onClick={()=>window.print()}>Print / PDF report</button><button onClick={reset}>Reset demo data</button></div></footer>
    </main>
  </div>
}
function Stat({label,value,sub,icon}:{label:string,value:string,sub:string,icon:string}){return <div className="stat-card"><div className="stat-top"><span>{label}</span><i>{icon}</i></div><strong>{value}</strong><small>{sub}</small></div>}
function PanelHead({title,subtitle}:{title:string,subtitle:string}){return <div className="panel-head"><div><h3>{title}</h3><p>{subtitle}</p></div><span className="panel-mark">✦</span></div>}
function Field({label,children}:{label:string,children:React.ReactNode}){return <label className="field"><span>{label}</span>{children}</label>}
function Stars({value,onChange}:{value:number,onChange:(n:number)=>void}){return <div className="stars" aria-label={`Rating ${value} out of 5`}>{[1,2,3,4,5].map(n=><button type="button" key={n} className={n<=value?'selected':''} onClick={()=>onChange(n)} aria-label={`${n} stars`}>★</button>)}<small>{value}/5</small></div>}
function ExamPlanner(){
  const [days,setDays]=useState('7'),[start,setStart]=useState('08:00')
  const [submitted,setSubmitted]=useState(false)
  const [wakeTime,setWakeTime]=useState('07:00')
  const [submittedBed,setSubmittedBed]=useState(false)
  const bedtimeOptions = [6,5,4].map(cycles => {
    const [h,m] = wakeTime.split(':').map(Number)
    const wake = new Date(2000,0,2,h,m)
    wake.setMinutes(wake.getMinutes() - cycles*90 - 15)
    return {cycles, time:wake.toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}
  })
  const schedule=Array.from({length:Number(days)},(_,i)=>({day:i+1,study:['08:00–10:00 Focus block','10:30–12:30 Practice / revision','14:00–16:00 Concepts and notes','17:00–19:00 Light revision'][i%4]}))
  return <div className="planner-layout"><section className="panel"><PanelHead title="Exam week sleep preserver" subtitle="Create a protective routine with capped study time."/><div className="form"><Field label="Exam preparation days"><select value={days} onChange={e=>{setDays(e.target.value);setSubmitted(false)}}><option value="3">3 days</option><option value="5">5 days</option><option value="7">7 days</option><option value="10">10 days</option><option value="14">14 days</option></select></Field><Field label="Preferred start time"><input type="time" value={start} onChange={e=>{setStart(e.target.value);setSubmitted(false)}}/></Field><button className="primary" onClick={()=>setSubmitted(true)}>Generate balanced timetable</button></div><div className="confidence">Plan guardrails: no more than 8 hours of study per day and a protected 7-hour sleep opportunity. Aim for 8 hours when possible.</div></section><section className="panel"><PanelHead title="Your study rhythm" subtitle="Suggested repeatable daily structure."/><div className="schedule">{schedule.map(x=><div className="schedule-row" key={x.day}><b>DAY {x.day}</b><span>{x.study}</span></div>)}</div>{submitted&&<div className="goal-note"><span>✓</span><div><b>Your {days}-day plan is ready</b><small>Start at {start}. Adjust blocks to your class and exam schedule.</small></div></div>}</section><section className="panel bedtime-panel"><PanelHead title="Bedtime planner" subtitle="A rough 90-minute-cycle planning heuristic."/><div className="form"><Field label="I want to wake up at"><input type="time" value={wakeTime} onChange={e=>{setWakeTime(e.target.value);setSubmittedBed(false)}}/></Field><button className="primary" onClick={()=>setSubmittedBed(true)}>Calculate bedtime options</button></div>{submittedBed&&<div className="bedtime-options">{bedtimeOptions.map(o=><div className="bedtime-option" key={o.cycles}><span>{o.cycles} estimated cycles</span><b>{o.time}</b></div>)}</div>}<p className="small-copy">Includes 15 minutes to fall asleep. Sleep cycles vary across people and nights; 90 minutes is not a reliable biological timer. Prioritize enough total sleep and a consistent schedule over cycle timing.</p></section></div>
}
export default App
