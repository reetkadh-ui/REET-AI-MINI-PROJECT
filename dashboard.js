// ─── AUTH ─────────────────────────────────────────────────────────────────────
const user = requireAuth();
renderUserInfo();

// ─── SOUND ENGINE ─────────────────────────────────────────────────────────────
let soundEnabled = true;
const AudioContext = window.AudioContext || window.webkitAudioContext;
let audioCtx = null;

function initAudio(){
  if(!audioCtx) audioCtx = new AudioContext();
  if(audioCtx.state === 'suspended') audioCtx.resume();
}

function playSound(type){
  if(!soundEnabled) return;
  initAudio();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  const now = audioCtx.currentTime;
  
  if(type === 'click'){
    osc.type = 'sine';
    osc.frequency.setValueAtTime(600, now);
    osc.frequency.exponentialRampToValueAtTime(300, now + 0.1);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
    osc.start(now);
    osc.stop(now + 0.1);
  } else if(type === 'success'){
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(400, now);
    osc.frequency.setValueAtTime(600, now + 0.1);
    osc.frequency.setValueAtTime(800, now + 0.2);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.linearRampToValueAtTime(0, now + 0.4);
    osc.start(now);
    osc.stop(now + 0.4);
  } else if(type === 'predict'){
    osc.type = 'square';
    osc.frequency.setValueAtTime(200, now);
    osc.frequency.exponentialRampToValueAtTime(800, now + 0.3);
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.linearRampToValueAtTime(0, now + 0.3);
    osc.start(now);
    osc.stop(now + 0.3);
  }
}

function toggleSound(){
  soundEnabled = !soundEnabled;
  const btn = document.getElementById('soundToggle');
  if(btn){
    btn.classList.toggle('muted', !soundEnabled);
    btn.textContent = soundEnabled ? '🔊' : '🔇';
  }
  if(soundEnabled) playSound('click');
}

// ─── MODELS & DATA ─────────────────────────────────────────────────────────────
const MODEL_URL='https://justadudewhohacks.github.io/face-api.js/models';
let modelsLoaded=false,cameraRunning=false,detectionInterval=null;
let currentEmotion=null,emotionScores={},stream=null;
let emotionHistory=[], moodHistory=[], stressHistory=[], sliderValues={};

async function loadUserData(){
  try{
    const r=await fetch('/api/user_data');
    if(r.ok){
      const d=await r.json();
      if(d.moodHistory) moodHistory=d.moodHistory;
      if(d.stressHistory) stressHistory=d.stressHistory;
      if(d.sliderValues) sliderValues=d.sliderValues;
      refreshMoodChart();
      refreshStressChart();
      renderStressHistoryCards();
      Object.keys(sliderValues).forEach(id=>{
        const el = document.getElementById(id);
        if(el) {
          el.value = sliderValues[id];
          const event = new Event('input');
          el.dispatchEvent(event);
        }
      });
    }
  }catch(e){}
}

function saveUserData(){
  const data = {moodHistory, stressHistory, sliderValues};
  fetch('/api/user_data',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}).catch(()=>{});
}

const EMAP={happy:{emoji:'😊',color:'#ffd700',label:'Happy',stress:-2},neutral:{emoji:'😐',color:'#b2bec3',label:'Neutral',stress:0},sad:{emoji:'😢',color:'#6495ed',label:'Sad',stress:1},angry:{emoji:'😠',color:'#ff4757',label:'Angry',stress:2.5},fearful:{emoji:'😨',color:'#a29bfe',label:'Fearful',stress:2},disgusted:{emoji:'🤢',color:'#00b894',label:'Disgusted',stress:1.5},surprised:{emoji:'😮',color:'#fd79a8',label:'Surprised',stress:.5}};

async function loadModels(){
  try{
    document.getElementById('loaderFill').style.width='20%';
    document.getElementById('loadStatus').textContent='Loading face detector...';
    await faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL);
    document.getElementById('loaderFill').style.width='70%';
    document.getElementById('loadStatus').textContent='Loading expression model...';
    await faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL);
    document.getElementById('loaderFill').style.width='100%';
    modelsLoaded=true;
    setTimeout(()=>document.getElementById('loadingOverlay').classList.add('hidden'),500);
  }catch{
    modelsLoaded=false;
    document.getElementById('loadStatus').textContent='Offline mode — simulation active';
    document.getElementById('loaderFill').style.background='#ff4757';
    setTimeout(()=>document.getElementById('loadingOverlay').classList.add('hidden'),1500);
  }
}

// ─── CAMERA ───────────────────────────────────────────────────────────────────
document.getElementById('startCam').addEventListener('click',async()=>{
  playSound('click');
  try{
    stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user'},audio:false});
    const video=document.getElementById('video');
    video.srcObject=stream; video.style.display='block';
    document.getElementById('camPlaceholder').style.display='none';
    cameraRunning=true;
    document.getElementById('startCam').disabled=true;
    document.getElementById('stopCam').disabled=false;
    setCamStatus(true);
    document.getElementById('eiDot').classList.add('active');
    document.getElementById('eiText').textContent='Emotion data active — included in prediction ✓';
    if(modelsLoaded){video.onloadedmetadata=()=>{const o=document.getElementById('overlay');o.width=video.videoWidth;o.height=video.videoHeight;startDetection();};}
    else simulateEmotions();
  }catch{alert('Camera access denied or unavailable.');}
});

document.getElementById('stopCam').addEventListener('click',stopCamera);

function stopCamera(){
  playSound('click');
  if(stream){stream.getTracks().forEach(t=>t.stop());stream=null;}
  clearInterval(detectionInterval);
  const video=document.getElementById('video');
  video.style.display='none';
  document.getElementById('camPlaceholder').style.display='flex';
  cameraRunning=false;
  document.getElementById('startCam').disabled=false;
  document.getElementById('stopCam').disabled=true;
  setCamStatus(false);
  document.getElementById('eiDot').classList.remove('active');
  document.getElementById('eiText').textContent='Start camera to include emotion data';
  currentEmotion=null; emotionScores={};
  document.getElementById('detectedEmoji').textContent='—';
  document.getElementById('detectedLabel').textContent='Waiting...';
  document.getElementById('emotionBars').innerHTML='';
}

function setCamStatus(on){
  document.getElementById('camStatus').innerHTML=`<span class="status-dot ${on?'active':'inactive'}"></span> ${on?'Active':'Off'}`;
}

function startDetection(){
  const video=document.getElementById('video'),overlay=document.getElementById('overlay');
  detectionInterval=setInterval(async()=>{
    if(!cameraRunning||video.paused)return;
    try{
      const det=await faceapi.detectSingleFace(video,new faceapi.TinyFaceDetectorOptions()).withFaceExpressions();
      const ctx=overlay.getContext('2d');
      ctx.clearRect(0,0,overlay.width,overlay.height);
      if(det){
        const {x,y,width,height}=det.detection.box;
        
        // Sci-Fi HUD Bounding Box
        ctx.strokeStyle = 'rgba(14, 165, 233, 0.4)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, width, height);
        
        // HUD Corners
        const cl = 20; 
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#8b5cf6';
        ctx.beginPath(); ctx.moveTo(x, y+cl); ctx.lineTo(x, y); ctx.lineTo(x+cl, y); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x+width-cl, y); ctx.lineTo(x+width, y); ctx.lineTo(x+width, y+cl); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x, y+height-cl); ctx.lineTo(x, y+height); ctx.lineTo(x+cl, y+height); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x+width-cl, y+height); ctx.lineTo(x+width, y+height); ctx.lineTo(x+width, y+height-cl); ctx.stroke();

        // Scanning Laser
        const scanY = y + (Date.now() % 2000 / 2000) * height;
        ctx.beginPath(); ctx.moveTo(x, scanY); ctx.lineTo(x+width, scanY); 
        ctx.strokeStyle = 'rgba(14, 165, 233, 0.8)'; ctx.lineWidth = 2; ctx.stroke();
        
        // Data overlay
        ctx.font = '12px "Space Grotesk", monospace';
        ctx.fillStyle = '#0ea5e9';
        ctx.fillText(`TARGET ACQUIRED`, x, y - 20);
        ctx.fillText(`CONF: ${(det.detection.score * 100).toFixed(1)}%`, x, y - 6);

        const expr=det.expressions;
        emotionScores=expr;
        const top=Object.entries(expr).sort((a,b)=>b[1]-a[1])[0];
        if(top)updateEmotionDisplay(top[0],expr);
      }
    }catch{}
  },700);
}

function simulateEmotions(){
  const ems=['happy','neutral','sad','angry','fearful','surprised'];
  detectionInterval=setInterval(()=>{
    if(!cameraRunning)return;
    const picked=ems[Math.floor(Math.random()*ems.length)];
    const scores={};
    ems.forEach(e=>{scores[e]=Math.random()*.15;});
    scores[picked]=.55+Math.random()*.4;
    const total=Object.values(scores).reduce((a,b)=>a+b,0);
    Object.keys(scores).forEach(k=>scores[k]/=total);
    emotionScores=scores; updateEmotionDisplay(picked,scores);
  },2000);
}

function updateEmotionDisplay(emotion,scores){
  currentEmotion=emotion;
  const info=EMAP[emotion]||{emoji:'🙂',color:'#aaa',label:emotion};
  document.getElementById('detectedEmoji').textContent=info.emoji;
  document.getElementById('detectedLabel').textContent=info.label;
  document.getElementById('detectedLabel').style.color=info.color;

  const barsEl=document.getElementById('emotionBars');
  barsEl.innerHTML=Object.entries(scores).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([e,v])=>{
    const ei=EMAP[e]||{color:'#888',label:e};
    const pct=Math.round(v*100);
    return `<div class="ebar-row"><span class="ebar-name">${ei.label}</span><div class="ebar-track"><div class="ebar-fill" style="width:${pct}%;background:${ei.color}"></div></div><span class="ebar-pct">${pct}%</span></div>`;
  }).join('');

  // Stress gauge
  updateStressGauge(emotion, scores);

  // Log to mood history
  const entry={emotion,emoji:info.emoji,label:info.label,color:info.color,time:new Date().toLocaleTimeString('en',{hour:'2-digit',minute:'2-digit'})};
  emotionHistory.push(entry);
  if(emotionHistory.length>10)emotionHistory.shift();
  document.getElementById('emotionHistory').innerHTML=emotionHistory.map(h=>`<span class="eh-chip">${h.emoji}</span>`).join('');

  moodHistory.push({...entry,ts:Date.now()});
  if(moodHistory.length>50)moodHistory.shift();
  refreshMoodChart();
  saveUserData();
}

// ─── STRESS GAUGE ─────────────────────────────────────────────────────────────
function updateStressGauge(emotion, scores){
  const info=EMAP[emotion]||{stress:0};
  let base=5;
  base+=info.stress;
  Object.entries(scores).forEach(([e,v])=>{base+=(EMAP[e]?.stress||0)*v;});
  base=Math.max(1,Math.min(10,base));

  const canvas=document.getElementById('stressGauge');
  const ctx=canvas.getContext('2d');
  ctx.clearRect(0,0,160,90);
  const cx=80,cy=85,r=65,start=Math.PI,end=0;
  ctx.beginPath();ctx.arc(cx,cy,r,start,end);
  ctx.strokeStyle='rgba(255,255,255,.08)';ctx.lineWidth=10;ctx.stroke();
  const pct=(base-1)/9;
  const angle=Math.PI+(Math.PI*pct);
  const color=base<4?'#00ffb3':base<7?'#ffb800':'#ff4757';
  ctx.beginPath();ctx.arc(cx,cy,r,start,start+(Math.PI*pct));
  ctx.strokeStyle=color;ctx.lineWidth=10;ctx.lineCap='round';ctx.stroke();

  document.getElementById('sdVal').textContent=base.toFixed(1);
  document.getElementById('sdVal').style.color=color;
  const lvl=base<4?'🟢 Low':base<7?'🟡 Moderate':'🔴 High';
  document.getElementById('sdLevel').textContent=lvl;
  document.getElementById('sdLevel').style.color=color;

  stressHistory.push({score:parseFloat(base.toFixed(1)),emotion,time:new Date().toLocaleTimeString(),ts:Date.now()});
  if(stressHistory.length>50)stressHistory.shift();
  refreshStressChart();
  renderStressHistoryCards();
  saveUserData();
}

// ─── CHARTS ───────────────────────────────────────────────────────────────────
let moodChartInst=null,stressChartInst=null,radarChartInst=null;

function updateRadarChart(d) {
  const ctx = document.getElementById('radarChart');
  if(!ctx) return;
  const data = [
    Math.min(100, (d.sleep / 9) * 100),
    Math.min(100, (d.study / 8) * 100),
    Math.max(0, 100 - (d.screen / 6) * 100), 
    Math.min(100, (d.activity / 5) * 100),
    Math.max(0, 100 - (d.stress / 10) * 100),
    (d.gpa / 10) * 100
  ];
  if(radarChartInst) radarChartInst.destroy();
  radarChartInst = new Chart(ctx, {
    type: 'radar',
    data: {
      labels: ['Sleep', 'Study', 'Screen Focus', 'Activity', 'Calmness', 'GPA'],
      datasets: [{
        label: 'Student Profile',
        data: data,
        backgroundColor: 'rgba(139, 92, 246, 0.25)',
        borderColor: '#8b5cf6',
        pointBackgroundColor: '#0ea5e9',
        pointBorderColor: '#fff',
        pointHoverBackgroundColor: '#fff',
        pointHoverBorderColor: '#0ea5e9',
        borderWidth: 2
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        r: {
          angleLines: { color: 'rgba(255,255,255,0.1)' },
          grid: { color: 'rgba(255,255,255,0.1)' },
          pointLabels: { color: '#94a3b8', font: { family: 'Inter', size: 11, weight: '600' } },
          ticks: { display: false, min: 0, max: 100 }
        }
      },
      plugins: { legend: { display: false } }
    }
  });
}

function refreshMoodChart(){
  const ctx=document.getElementById('moodChart');
  if(!ctx)return;
  const labels=moodHistory.slice(-20).map(m=>m.time);
  const emotionToNum={happy:5,surprised:4,neutral:3,disgusted:2,fearful:2,sad:1,angry:0};
  const data=moodHistory.slice(-20).map(m=>emotionToNum[m.emotion]??3);
  if(moodChartInst)moodChartInst.destroy();
  moodChartInst=new Chart(ctx,{type:'line',data:{labels,datasets:[{label:'Mood Level',data,borderColor:'#6c63ff',backgroundColor:'rgba(108,99,255,.12)',tension:.4,fill:true,pointBackgroundColor:moodHistory.slice(-20).map(m=>(EMAP[m.emotion]||{color:'#6c63ff'}).color),pointRadius:5}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{y:{min:0,max:5,ticks:{stepSize:1,callback:v=>['😠','😢','😐','😐','😊','🤩'][v]||v,color:'#8892b0'},grid:{color:'rgba(255,255,255,.05)'}},x:{ticks:{color:'#8892b0',maxTicksLimit:8},grid:{color:'rgba(255,255,255,.05)'}}}}});
  renderMoodLogGrid();
}

function refreshStressChart(){
  const ctx=document.getElementById('stressChart');
  if(!ctx)return;
  const labels=stressHistory.slice(-20).map(s=>s.time);
  const data=stressHistory.slice(-20).map(s=>s.score);
  if(stressChartInst)stressChartInst.destroy();
  stressChartInst=new Chart(ctx,{type:'line',data:{labels,datasets:[{label:'Stress Score',data,borderColor:'#ff6584',backgroundColor:'rgba(255,101,132,.1)',tension:.4,fill:true,pointBackgroundColor:data.map(v=>v<4?'#00ffb3':v<7?'#ffb800':'#ff4757'),pointRadius:5}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{y:{min:0,max:10,ticks:{color:'#8892b0'},grid:{color:'rgba(255,255,255,.05)'}},x:{ticks:{color:'#8892b0',maxTicksLimit:8},grid:{color:'rgba(255,255,255,.05)'}}}}});
}

function renderMoodLogGrid(){
  const el=document.getElementById('moodLogGrid');
  if(!el)return;
  el.innerHTML=moodHistory.slice(-8).reverse().map(m=>`<div class="mood-log-item"><div class="mli-emoji">${m.emoji}</div><div style="color:${m.color};font-size:.72rem;font-weight:600">${m.label}</div><div class="mli-time">${m.time}</div></div>`).join('');
}

function renderStressHistoryCards(){
  const el=document.getElementById('stressHistoryCards');
  if(!el)return;
  el.innerHTML=stressHistory.slice(-5).reverse().map(s=>{
    const c=s.score<4?'var(--green)':s.score<7?'var(--warn)':'var(--danger)';
    return `<div class="shc-item"><span>${(EMAP[s.emotion]||{emoji:'😐'}).emoji} ${s.time}</span><span class="shc-score" style="color:${c}">${s.score}/10</span></div>`;
  }).join('');
}

const DAILY_TASKS=[
  {id:'deepBreath',label:'5-minute deep breathing',hint:'inhale 4s, hold 4s, exhale 6s',done:false},
  {id:'boxBreath',label:'Box breathing session',hint:'4-4-4-4 rhythm for calm focus',done:false},
  {id:'gratitude',label:'Write three things you are grateful for',hint:'Use the journal below',done:false},
  {id:'mindfulBreak',label:'Take a mindful break',hint:'Stretch or step outside for 3 minutes',done:false}
];
let dailyTasks=[];
let journalState={lastEntry:'',sentiment:'—',savedAt:''};

function loadDailyTasks(){
  const saved=JSON.parse(localStorage.getItem('mindscopeTasks')||'null');
  dailyTasks=saved&&Array.isArray(saved)?saved:DAILY_TASKS.map(task=>({...task}));
  renderTaskList();
  fetch('/api/tasks').then(r=>r.json()).then(data=>{
    if(Array.isArray(data)&&data.length){
      dailyTasks=data;
      saveDailyTasks();
      renderTaskList();
    }
  }).catch(()=>{});
}

function saveDailyTasks(){
  localStorage.setItem('mindscopeTasks',JSON.stringify(dailyTasks));
  fetch('/api/tasks',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(dailyTasks)}).catch(()=>{});
}

function renderTaskList(){
  const el=document.getElementById('taskList');
  if(!el)return;
  el.innerHTML=dailyTasks.map(task=>`
    <div class="task-item">
      <label class="task-info"><span class="task-title">${task.label}</span><span class="task-hint">${task.hint}</span></label>
      <input type="checkbox" class="task-checkbox" data-task="${task.id}" ${task.done?'checked':''} />
    </div>
  `).join('');
  document.querySelectorAll('.task-checkbox').forEach(cb=>{
    cb.addEventListener('change',()=>toggleTask(cb.dataset.task));
  });
  updateWellnessSummary();
}

function toggleTask(id){
  dailyTasks=dailyTasks.map(task=>task.id===id?{...task,done:!task.done}:task);
  saveDailyTasks();
  renderTaskList();
  // Animate task completion
  const checkbox=document.querySelector(`[data-task="${id}"]`);
  if(checkbox&&checkbox.checked){
    playSound('success');
    const taskItem=checkbox.closest('.task-item');
    taskItem.style.animation='bounceIn .5s ease-out';
    setTimeout(()=>taskItem.style.animation='',500);
  }
}

function resetTasks(){
  dailyTasks=DAILY_TASKS.map(task=>({...task}));
  saveDailyTasks();
  renderTaskList();
}

function updateWellnessSummary(){
  const focusEl=document.getElementById('summaryFocus');
  const moodEl=document.getElementById('summaryMood');
  const promptEl=document.getElementById('summaryPrompt');
  if(!focusEl||!moodEl||!promptEl)return;
  const completed=dailyTasks.filter(t=>t.done).length;
  const total=dailyTasks.length;
  focusEl.textContent=completed===total? 'Great job — all wellness rituals are complete!' : `Complete ${total-completed} wellness ritual${total-completed===1?'':'s'} today.`;
  moodEl.textContent=currentEmotion? `${EMAP[currentEmotion]?.emoji||'🙂'} ${EMAP[currentEmotion]?.label||currentEmotion}` : 'Awaiting emotion detection.';
  const sentiment=journalState.sentiment||'Neutral';
  promptEl.textContent=`Mood: ${sentiment}. Write one thing you are grateful for.`;

  // Animate summary cards
  animateSummaryCards();
}

function animateSummaryCards(){
  const cards=document.querySelectorAll('.summary-card');
  cards.forEach((card,index)=>{
    setTimeout(()=>{
      card.style.animation='bounceIn .6s ease-out';
      setTimeout(()=>card.style.animation='',600);
    },index*100);
  });
}

function analyzeSentiment(text){
  const lower=text.toLowerCase();
  if(/\b(good|great|happy|grateful|thank|blessed|calm|peaceful|positive)\b/.test(lower))return 'Positive';
  if(/\b(stressed|anxious|sad|tired|overwhelmed|worried|angry)\b/.test(lower))return 'Reflective';
  return 'Neutral';
}

function loadJournal(){
  const saved=JSON.parse(localStorage.getItem('mindscopeJournal')||'null');
  if(saved){journalState=saved;document.getElementById('journalEntry').value=saved.lastEntry;renderJournalState();}
  fetch('/api/journal').then(r=>r.json()).then(data=>{
    if(data && data.lastEntry){
      journalState=data;
      document.getElementById('journalEntry').value=data.lastEntry;
      renderJournalState();
      localStorage.setItem('mindscopeJournal',JSON.stringify(data));
    }
  }).catch(()=>{});
}

function renderJournalState(){
  document.getElementById('journalSentiment').textContent=`Mood: ${journalState.sentiment}`;
  document.getElementById('journalSavedAt').textContent=journalState.savedAt?`Saved: ${journalState.savedAt}`:'';
}

function saveJournalEntry(){
  const entry=document.getElementById('journalEntry').value.trim();
  if(!entry)return;
  journalState={lastEntry:entry,sentiment:analyzeSentiment(entry),savedAt:new Date().toLocaleDateString()};
  localStorage.setItem('mindscopeJournal',JSON.stringify(journalState));
  fetch('/api/journal',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(journalState)}).catch(()=>{});
  renderJournalState();
  playSound('success');
}

function clearHistory(type){
  playSound('click');
  if(type==='mood'){moodHistory=[];if(moodChartInst){moodChartInst.destroy();moodChartInst=null;}document.getElementById('moodLogGrid').innerHTML='';}
  if(type==='stress'){stressHistory=[];if(stressChartInst){stressChartInst.destroy();stressChartInst=null;}document.getElementById('stressHistoryCards').innerHTML='';}
  saveUserData();
}

// ─── TABS ─────────────────────────────────────────────────────────────────────
function switchCTab(id){
  playSound('click');
  document.querySelectorAll('.ctab-content').forEach(t=>t.classList.remove('active'));
  document.querySelectorAll('.ctab').forEach(b=>b.classList.remove('active'));
  document.getElementById('content-'+id).classList.add('active');
  document.getElementById('ctab-'+id).classList.add('active');
  if(id==='mood')setTimeout(refreshMoodChart,50);
  if(id==='stress')setTimeout(refreshStressChart,50);
}

// ─── SLIDERS ─────────────────────────────────────────────────────────────────
[{id:'sleep',d:'sleepVal',f:v=>v+'h'},{id:'study',d:'studyVal',f:v=>v+'h'},{id:'screen',d:'screenVal',f:v=>v+'h'},{id:'activity',d:'activityVal',f:v=>v+'h'},{id:'stress',d:'stressVal',f:v=>v+'/10'},{id:'gpa',d:'gpaVal',f:v=>parseFloat(v).toFixed(1)}]
.forEach(({id,d,f})=>{
  const el=document.getElementById(id);
  const dEl=document.getElementById(d);
  if(el&&dEl){
    el.addEventListener('input',()=>{
      dEl.textContent=f(el.value);
      sliderValues[id] = el.value;
      saveUserData();
    });
  }
});

// ─── PREDICTION ───────────────────────────────────────────────────────────────
document.getElementById('predictBtn').addEventListener('click',runPrediction);

function clamp(v,a,b){return Math.max(a,Math.min(b,v));}

function runPrediction(){
  playSound('predict');
  const d={sleep:+document.getElementById('sleep').value,study:+document.getElementById('study').value,screen:+document.getElementById('screen').value,activity:+document.getElementById('activity').value,stress:+document.getElementById('stress').value,gpa:+document.getElementById('gpa').value};
  let eBoost=0,eStress=0;
  if(currentEmotion&&emotionScores){
    eBoost=(emotionScores.happy||0)*1.5+(emotionScores.neutral||0)*.5-(emotionScores.sad||0)-(emotionScores.angry||0)*1.2-(emotionScores.fearful||0)*.8;
    eStress=(emotionScores.angry||0)*2.5+(emotionScores.fearful||0)*2+(emotionScores.sad||0)*1.5-(emotionScores.happy||0);
  }
  let gpa=d.gpa+(d.sleep-5)*.15+(d.study-4)*.1-d.screen*.08+(d.activity/5)*.12-(d.stress-3)*.1+eBoost*.3;
  gpa=clamp(gpa,0,10);
  let stress=d.stress+(10-d.sleep)*.25+Math.max(0,d.study-8)*.3+d.screen*.2-(d.activity/4)*.4+eStress*.5;
  stress=clamp(stress,1,10);
  let burnout=clamp((stress-3)/7,0,1)*40+clamp((d.study-6)/10,0,1)*20+clamp((7-d.sleep)/5,0,1)*20+clamp(d.screen/6,0,1)*10-clamp(d.activity/10,0,1)*15;
  if(currentEmotion==='sad'||currentEmotion==='angry')burnout+=10;
  if(currentEmotion==='happy')burnout-=8;
  burnout=clamp(burnout,0,100);
  let prod=50+(d.sleep-5)*3+clamp((d.study-2)*2.5,0,25)-d.screen*2+(d.activity/10)*12-(d.stress-3)*2.5+eBoost*5-burnout*.15;
  prod=clamp(prod,0,100);

  displayPredictions({gpa,stress,burnout,productivity:prod});
  displaySHAP(d,eBoost);
  updateRadarChart(d);
  displayRecommendations({gpa,stress,burnout,productivity:prod,d});
  document.getElementById('predBadge').textContent='Updated ✓';
  document.getElementById('predBadge').className='pred-badge ready';
  updateWellnessSummary();
}

function displayPredictions({gpa,stress,burnout,productivity}){
  const set=(val,id,meterId,statusId,max,statusFn)=>{
    document.getElementById(id).textContent=val;
    const meter=document.getElementById(meterId);
    meter.style.width=(parseFloat(val)/max*100)+'%';
    // Animate meter fill
    meter.style.animation='glow .8s ease-out';
    setTimeout(()=>meter.style.animation='',800);
    document.getElementById(statusId).textContent=statusFn(parseFloat(val));
    document.getElementById(meterId).closest('.pred-card').classList.add('active');
  };
  set(gpa.toFixed(2)+' / 10','predGPA','mGPA','statusGPA',10,v=>v>=8?'🟢 Excellent':v>=6?'🟡 Good':v>=4?'🟠 Average':'🔴 Needs Work');
  set(stress.toFixed(1)+' / 10','predStress','mStress','statusStress',10,v=>v<=3?'🟢 Healthy':v<=6?'🟡 Moderate':v<=8?'🟠 High':'🔴 Critical');
  set(burnout.toFixed(0)+'%','predBurnout','mBurnout','statusBurnout',100,v=>v<25?'🟢 Low Risk':v<50?'🟡 Moderate':v<75?'🟠 High Risk':'🔴 Critical');
  set(productivity.toFixed(0)+' / 100','predProductivity','mProductivity','statusProductivity',100,v=>v>=75?'🟢 High Performer':v>=50?'🟡 Moderate':v>=30?'🟠 Below Avg':'🔴 Low');

  const ab=document.getElementById('alertBox');
  ab.style.display='block';
  if(burnout>=75||stress>=8){ab.className='alert-box danger';ab.textContent='🚨 High burnout & stress! Immediate rest recommended.';}
  else if(burnout>=50||stress>=6){ab.className='alert-box warn';ab.textContent='⚠️ Moderate risk. Reduce workload and increase sleep.';}
  else{ab.className='alert-box good';ab.textContent='✅ Healthy zone! Keep up your habits.';}
  // Animate alert box
  ab.style.animation='slideIn .5s ease-out';
  setTimeout(()=>ab.style.animation='',500);
}

function displaySHAP(d,eBoost){
  const raw={'Sleep':(d.sleep-7)*8,'Study Hrs':(d.study-6)*6,'Screen Time':d.screen*5,'Exercise':d.activity*3,'Stress Level':d.stress*7,'Emotion':cameraRunning?Math.abs(eBoost*10):0,'GPA Base':d.gpa*5};
  const sum=Object.values(raw).map(Math.abs).reduce((a,b)=>a+b,0)||1;
  const data=Object.fromEntries(Object.entries(raw).map(([k,v])=>[k,Math.round(Math.abs(v)/sum*100)]));
  document.getElementById('shapSection').style.display='block';
  document.getElementById('shapBars').innerHTML=Object.entries(data).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`<div class="shap-row"><span class="shap-name">${k}</span><div class="shap-track"><div class="shap-fill" style="width:${v}%"></div></div><span class="shap-pct">${v}%</span></div>`).join('');
}

function displayRecommendations({gpa,stress,burnout,productivity,d}){
  const recs=[];
  if(d.sleep<6)recs.push('Increase sleep to 7–8 hours nightly.');
  if(d.screen>4)recs.push('Reduce screen time. Try a 2-hour digital detox.');
  if(d.activity<2)recs.push('Add 30 mins physical activity daily.');
  if(d.stress>=7)recs.push('Practice mindfulness or breathing exercises.');
  if(burnout>=50)recs.push('Use Pomodoro technique to prevent burnout.');
  if(gpa<6)recs.push('Review study strategies — consider tutoring.');
  if(currentEmotion==='sad'||currentEmotion==='angry')recs.push('Negative emotion detected — talk to someone you trust.');
  if(recs.length===0)recs.push('All indicators healthy — maintain your routine!');
  const el=document.getElementById('recommendations');
  el.style.display='block';
  document.getElementById('recList').innerHTML=recs.map(r=>`<li>${r}</li>`).join('');
}

// ─── CHATBOT ──────────────────────────────────────────────────────────────────
const BOT_RESPONSES={
  'stressed':['I hear you. Stress is tough, but manageable! Try the 4-7-8 breathing: inhale 4s, hold 7s, exhale 8s. Have you tried our Stress Assessment?','Remember: every expert was once a student. Take it one step at a time. Try 5 mins of meditation right now.'],
  'study':['Try the Pomodoro technique: 25 min study, 5 min break. Your brain needs those breaks to consolidate memory!','Space repetition is the most effective study method. Review material after 1 day, 1 week, then 1 month.'],
  'sleep':['Aim for 7–9 hours consistently. Try going to bed at the same time daily. Avoid screens 1 hour before bed.','Sleep is when your brain consolidates learning. Poor sleep = poor memory retention. Prioritize it!'],
  'scores':()=>{const last=JSON.parse(localStorage.getItem('dlml_assess_stress')||'[]').slice(-1)[0];return last?`Your last stress assessment score was ${last.score}/40 (${last.level}). Want to retake it?`:'You haven\'t taken a stress assessment yet. Visit the Assessment page!';},
  'burnout':['Signs of burnout: exhaustion, cynicism, reduced efficacy. Take our Burnout Assessment to get your score.','Prevention: set clear boundaries, celebrate small wins, and talk to your academic advisor.'],
  'anxiety':['It\'s normal to feel anxious. Try grounding: name 5 things you can see, 4 you can touch, 3 you can hear.','Our GAD-7 questionnaire in the Assessment page can help identify anxiety levels. Would you like to try it?'],
  'sad':['It\'s okay to feel sad sometimes. Reach out to a friend, counselor, or helpline. You\'re not alone.','Sadness often passes with time and support. Try going for a short walk outside — sunlight helps!'],
  'motivation':['Start with the 2-minute rule: if a task takes less than 2 minutes, do it now.','Break your goals into tiny daily wins. Progress, not perfection, is the key.'],
  'help':['I can help with: stress management, study tips, sleep advice, burnout prevention, and emotional support. What do you need?'],
  'hi':['Hello! 😊 How are you feeling today? I\'m here to support your academic and mental well-being.'],
  'hello':['Hi there! 👋 I\'m MindBot, your AI wellness companion. How can I help you today?'],
  'thanks':['You\'re welcome! Remember, taking care of your mental health is just as important as your studies. 💙'],
  'default':['I\'m here to help with stress, study tips, sleep, burnout, and emotional well-being. Could you tell me more about what\'s on your mind?','That\'s an interesting question. I specialize in student mental health and performance. Try asking about stress, sleep, or study strategies!']
};

function toggleChat(){
  const w=document.getElementById('chatWindow');
  const isOpen=w.classList.toggle('open');
  document.getElementById('chatBadge').style.display='none';
  if(isOpen)document.getElementById('chatInput').focus();
}

function sendChat(){
  const inp=document.getElementById('chatInput');
  const msg=inp.value.trim();
  if(!msg)return;
  addMsg(msg,'user');
  inp.value='';
  setTimeout(()=>respondBot(msg),600);
}

function sendSugg(btn){
  const msg=btn.textContent.replace(/^[^\w]+/,'').trim();
  addMsg(btn.textContent,'user');
  setTimeout(()=>respondBot(msg),600);
}

function addMsg(text,type){
  const el=document.createElement('div');
  el.className='chat-msg '+type;
  el.textContent=text;
  const msgs=document.getElementById('chatMessages');
  msgs.appendChild(el);
  msgs.scrollTop=msgs.scrollHeight;
}

function respondBot(msg){
  const lower=msg.toLowerCase();
  let resp=null;
  for(const key of Object.keys(BOT_RESPONSES)){
    if(lower.includes(key)){
      const r=BOT_RESPONSES[key];
      resp=typeof r==='function'?r():Array.isArray(r)?r[Math.floor(Math.random()*r.length)]:r;
      break;
    }
  }
  if(!resp){const d=BOT_RESPONSES.default;resp=d[Math.floor(Math.random()*d.length)];}
  
  // Show typing indicator
  const typingEl = document.createElement('div');
  typingEl.className = 'chat-msg bot';
  typingEl.innerHTML = '<div class="typing-indicator"><span></span><span></span><span></span></div>';
  const msgs=document.getElementById('chatMessages');
  msgs.appendChild(typingEl);
  msgs.scrollTop=msgs.scrollHeight;

  setTimeout(() => {
    typingEl.remove();
    addMsg(resp,'bot');
  }, 1200 + Math.random() * 800);
}

// ─── INIT ─────────────────────────────────────────────────────────────────────
window.addEventListener('load',()=>{
  const check=setInterval(()=>{
    if(typeof faceapi!=='undefined'){clearInterval(check);loadModels();}
  },100);
  setTimeout(()=>{clearInterval(check);document.getElementById('loadingOverlay').classList.add('hidden');},8000);
  loadUserData();
  loadDailyTasks();
  loadJournal();
  
  // Initial Radar Chart render
  setTimeout(() => {
    const d={sleep:+document.getElementById('sleep').value,study:+document.getElementById('study').value,screen:+document.getElementById('screen').value,activity:+document.getElementById('activity').value,stress:+document.getElementById('stress').value,gpa:+document.getElementById('gpa').value};
    updateRadarChart(d);
  }, 1000);

  document.getElementById('resetTasks').addEventListener('click',resetTasks);
  document.getElementById('saveJournal').addEventListener('click',saveJournalEntry);
  
  // PDF Export
  const exportBtn = document.getElementById('exportBtn');
  if(exportBtn){
    exportBtn.addEventListener('click', () => {
      playSound('predict');
      exportBtn.textContent = 'Generating PDF...';
      const element = document.querySelector('.dashboard');
      const opt = {
        margin: 0.5,
        filename: `MindScope_Analytics_${new Date().toISOString().split('T')[0]}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, logging: false },
        jsPDF: { unit: 'in', format: 'letter', orientation: 'landscape' }
      };
      html2pdf().set(opt).from(element).save().then(() => {
        exportBtn.textContent = '📄 Export PDF';
      });
    });
  }

  // Show chat badge after 3s
  setTimeout(()=>{document.getElementById('chatBadge').style.display='flex';},3000);
});
