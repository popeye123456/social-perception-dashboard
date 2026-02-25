// ── PolitiLens · FR4/FR5/FR6 Analytics Engine ──────────────────────────
let D = null;           // raw data
let activeTime = '1W';
let activePlat = 'ALL';
let activeTox  = 'ALL';
let sentChart = null, dmgChart = null, percChart = null;

const LANG_NAMES = { en:'English', fr:'French', de:'German', es:'Spanish', ar:'Arabic', hi:'Hindi' };

// ── BOOT ────────────────────────────────────────────────────────────────
async function boot() {
  try {
    const r = await fetch('data/data.json');
    D = await r.json();
    initProfile();
    setInterval(() => {
      document.getElementById('headerTime').textContent =
        new Date().toLocaleTimeString('en-GB', { hour:'2-digit', minute:'2-digit', second:'2-digit' });
    }, 1000);
    render();
  } catch(e) {
    console.error('Data load error', e);
  }
}

// ── PROFILE ─────────────────────────────────────────────────────────────
function initProfile() {
  const p = D.politician;
  document.getElementById('pAvatar').src = p.avatar;
  document.getElementById('pName').textContent = p.name;
  document.getElementById('pRole').textContent = `${p.position} · ${p.constituency}`;
  document.getElementById('pMeta').innerHTML = `
    <div class="pmeta-r">📞 <span>${p.phone}</span></div>
    <div class="pmeta-r">✉️ <span>${p.email}</span></div>
    <div class="pmeta-r">🌐 <span>${p.website}</span></div>
    <div class="pmeta-r">📍 <span>${p.region}, ${p.country}</span></div>
    <div class="pmeta-r">🏛️ <span>${p.office}</span></div>`;
  document.getElementById('pHandles').innerHTML = `
    <a class="hdl x-h" href="#">𝕏 ${p.social.x_handle}</a>
    <a class="hdl fb-h" href="#">f ${p.social.facebook_page}</a>
    <a class="hdl ig-h" href="#">📷 ${p.social.instagram_handle}</a>`;
  const c = p.company;
  document.getElementById('coLogo').src = c.logo;
  document.getElementById('coName').textContent = c.name;
  document.getElementById('coTag').textContent = c.tagline;
  document.getElementById('coMeta').innerHTML = `
    <div class="pmeta-r">🏭 <span>${c.industry}</span></div>
    <div class="pmeta-r">🌐 <span>${c.website}</span></div>
    <div class="pmeta-r">📅 <span>Est. ${c.founded}</span></div>
    <div class="pmeta-r">📍 <span>${c.address}</span></div>`;
}

// ── FILTER ──────────────────────────────────────────────────────────────
function getComments() {
  if (!D) return [];
  return D.comments.filter(c => {
    const platOk = activePlat === 'ALL' || c.platform === activePlat;
    const toxOk  = activeTox  === 'ALL' || String(c.toxicity) === activeTox;
    // time filter — use posted time within last N hours from latest post
    const hrs = { '1D':24, '1W':168, '2W':336, '1M':720 }[activeTime];
    const ref  = new Date('2026-02-19T18:00:00Z');
    const from = new Date(ref.getTime() - hrs * 3600000);
    const t    = new Date(c.timestamp);
    return platOk && toxOk && t >= from && t <= ref;
  });
}

// ── HELPERS ──────────────────────────────────────────────────────────────
function fmt(n) {
  if (n >= 1e6) return (n/1e6).toFixed(1)+'M';
  if (n >= 1e3) return (n/1e3).toFixed(1)+'K';
  return '' + n;
}
function clamp(v,a,b){ return Math.max(a,Math.min(b,v)); }

// ── RENDER ──────────────────────────────────────────────────────────────
function render() {
  const C = getComments();
  renderKPIs(C);
  renderSentiment(C);
  renderKeyphrases(C);
  renderPlatform(C);
  renderLanguage(C);
  renderTopics(C);
  renderDamage(C);
  renderDamageTimeline();
  renderFeed(C);
}

// ── KPIs ─────────────────────────────────────────────────────────────────
function renderKPIs(C) {
  const total = C.length || 1;
  const pos   = C.filter(c => c.sentiment==='positive').length;
  const neg   = C.filter(c => c.sentiment==='negative').length;
  const tox   = C.filter(c => c.toxicity).length;
  const langs = [...new Set(C.map(c=>c.language))].length;
  const avgScore = C.reduce((s,c)=>s+(c.sentiment_score||0),0)/total;

  // FR5 Perception Index (0-100): weighted sentiment, volume, toxicity penalty
  const rawIdx = ((avgScore + 1) / 2) * 100;       // 0-100 from avg score
  const volBonus = Math.min(10, total / 5);          // volume bonus up to 10
  const toxPenalty = (tox / total) * 20;            // toxicity penalty
  const percIdx = clamp(Math.round(rawIdx + volBonus - toxPenalty), 0, 100);
  const confidence = Math.min(100, Math.round(40 + total * 2 + langs * 5));

  // Reach
  const reach = D.posts.reduce((s,p)=>s+(p.metrics.reach||0),0);

  document.getElementById('kpiReach').textContent = fmt(reach);
  document.getElementById('kpiReachD').textContent = `↑ +${fmt(Math.round(reach*.08))} vs prior`;
  document.getElementById('kpiSentScore').textContent = avgScore.toFixed(2);
  const sentEl = document.getElementById('kpiSentD');
  sentEl.textContent = avgScore >= .3 ? '✓ Positive' : avgScore <= -.3 ? '✗ Negative' : '~ Mixed';
  sentEl.className = 'kpi-delta ' + (avgScore >= .3 ? 'up' : avgScore <= -.3 ? 'down' : 'neu');
  document.getElementById('kpiTox').textContent = tox;
  document.getElementById('kpiToxD').textContent = `↑ ${Math.round(tox/total*100)}% of comments`;
  document.getElementById('kpiComment').textContent = total;
  document.getElementById('kpiLang').textContent = langs;
  document.getElementById('kpiConfidence').textContent = `Confidence: ${confidence}%`;
  document.getElementById('kpiPerc').textContent = percIdx;
  const percD = document.getElementById('kpiPercDelta');
  percD.textContent = percIdx >= 60 ? '▲ Favourable' : percIdx >= 40 ? '→ Mixed' : '▼ At Risk';

  // Perception ring chart
  if (percChart) percChart.destroy();
  const ctx = document.getElementById('percRing').getContext('2d');
  percChart = new Chart(ctx, {
    type: 'doughnut',
    data: { datasets: [{ data: [percIdx, 100-percIdx], backgroundColor: ['#c9a84c','rgba(255,255,255,.12)'], borderWidth: 0 }] },
    options: { cutout:'80%', plugins:{ legend:{display:false}, tooltip:{enabled:false} }, animation:{ duration: 800 } }
  });
}

// ── SENTIMENT ─────────────────────────────────────────────────────────────
function renderSentiment(C) {
  const total = C.length || 1;
  const pos = C.filter(c=>c.sentiment==='positive').length;
  const neg = C.filter(c=>c.sentiment==='negative').length;
  const neu = C.filter(c=>c.sentiment==='neutral').length;
  const pp = Math.round(pos/total*100), np = Math.round(neg/total*100), nup = Math.round(neu/total*100);
  document.getElementById('cmtBadge').textContent = C.length + ' comments';
  document.getElementById('sentBars').innerHTML = `
    <div class="sent-row"><span class="sent-lbl">Positive</span><div class="sent-track"><div class="sent-fill fill-pos" style="width:${pp}%"></div></div><span class="sent-pct">${pp}%</span></div>
    <div class="sent-row"><span class="sent-lbl">Negative</span><div class="sent-track"><div class="sent-fill fill-neg" style="width:${np}%"></div></div><span class="sent-pct">${np}%</span></div>
    <div class="sent-row"><span class="sent-lbl">Neutral</span><div class="sent-track"><div class="sent-fill fill-neu" style="width:${nup}%"></div></div><span class="sent-pct">${nup}%</span></div>`;
  if (sentChart) sentChart.destroy();
  const ctx = document.getElementById('sentChart').getContext('2d');
  sentChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: ['+0.8–+1.0','0.5–0.8','0.0–0.5','-0.5–0.0','-0.8– -0.5','< -0.8'],
      datasets: [{
        label: 'Comments',
        data: [
          C.filter(c=>c.sentiment_score>=.8).length,
          C.filter(c=>c.sentiment_score>=.5&&c.sentiment_score<.8).length,
          C.filter(c=>c.sentiment_score>=0&&c.sentiment_score<.5).length,
          C.filter(c=>c.sentiment_score>-.5&&c.sentiment_score<0).length,
          C.filter(c=>c.sentiment_score>-.8&&c.sentiment_score<=-.5).length,
          C.filter(c=>c.sentiment_score<=-.8).length
        ],
        backgroundColor: ['#1a7a4a','#34d399','#86efac','#fca5a5','#e57373','#c0392b'],
        borderRadius: 5, borderWidth: 0
      }]
    },
    options: { responsive:true, maintainAspectRatio:false, plugins:{ legend:{display:false} },
      scales:{ x:{ticks:{color:'#9ca3af',font:{size:9}},grid:{display:false}}, y:{ticks:{color:'#9ca3af',font:{size:10}},grid:{color:'#f0ece4'}} } }
  });
}

// ── KEYPHRASES ────────────────────────────────────────────────────────────
function renderKeyphrases(C) {
  const counts = {};
  C.forEach(c => (c.keyphrases||[]).forEach(k => { counts[k] = (counts[k]||0) + 1; }));
  const sorted = Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,18);
  const colors = [
    ['#fde8e8','#c0392b'],['#fdeaea','#b91c1c'],['#fef3c7','#92400e'],
    ['#e8f0fe','#1a4a8a'],['#e8f5ee','#1a7a4a'],['#f5f3ff','#5b21b6']
  ];
  const wrap = document.getElementById('phraseCloud');
  wrap.innerHTML = sorted.map(([k,n],i) => {
    const size = n >= 3 ? 1.0 : n >= 2 ? .85 : .75;
    const [bg,cl] = colors[i % colors.length];
    return `<span class="phrase" style="background:${bg};border-color:${cl};color:${cl};font-size:${size*0.76}rem">${k} <strong>${n}</strong></span>`;
  }).join('');
}

// ── PLATFORM ─────────────────────────────────────────────────────────────
function renderPlatform(C) {
  const counts = { X:0, Facebook:0, Instagram:0 };
  C.forEach(c => { counts[c.platform] = (counts[c.platform]||0)+1; });
  const total = Math.max(1, Object.values(counts).reduce((a,b)=>a+b,0));
  const icons = { X:'𝕏', Facebook:'f', Instagram:'📷' };
  const cls   = { X:'x-ico', Facebook:'fb-ico', Instagram:'ig-ico' };
  const fill  = { X:'xf', Facebook:'ff', Instagram:'if' };
  document.getElementById('platBreak').innerHTML = ['X','Facebook','Instagram'].map(p => {
    const pct = Math.round(counts[p]/total*100);
    return `<div class="plat-row">
      <div class="plat-ico ${cls[p]}">${icons[p]}</div>
      <div class="plat-name">${p}</div>
      <div class="plat-track"><div class="plat-fill ${fill[p]}" style="width:${pct}%"></div></div>
      <div class="plat-val">${counts[p]} <span style="color:var(--muted);font-weight:400">(${pct}%)</span></div>
    </div>`;
  }).join('');
}

// ── LANGUAGE ──────────────────────────────────────────────────────────────
function renderLanguage(C) {
  const counts = {};
  C.forEach(c => { counts[c.language] = (counts[c.language]||0)+1; });
  const sorted = Object.entries(counts).sort((a,b)=>b[1]-a[1]);
  document.getElementById('langGrid').innerHTML = sorted.map(([l,n]) =>
    `<div class="lang-item"><div class="lang-code">${l.toUpperCase()}</div><div class="lang-count">${n}</div><div class="lang-name">${LANG_NAMES[l]||l}</div></div>`
  ).join('');
}

// ── TOPICS ────────────────────────────────────────────────────────────────
function renderTopics(C) {
  const counts = {};
  C.forEach(c => (c.topics||[]).forEach(t => { counts[t] = (counts[t]||0)+1; }));
  const sorted = Object.entries(counts).sort((a,b)=>b[1]-a[1]);
  const pal = [
    ['#e8f0fe','#1a4a8a'],['#fde8e8','#c0392b'],['#fef3c7','#92400e'],
    ['#e8f5ee','#1a7a4a'],['#f5f3ff','#5b21b6'],['#fde8ee','#be185d'],
    ['#fff7ed','#c2410c'],['#f0fdf4','#15803d']
  ];
  const icons = { migration:'🚢', human_rights:'⚖️', accountability:'🔎', political:'🗳️',
    economy:'💷', nhs:'🏥', crime:'🚔', policing:'👮', governance:'🏛️',
    border_control:'🛂', legal:'📜', housing:'🏘️', history:'📖' };
  document.getElementById('topicCloud').innerHTML = sorted.map(([t,n],i) => {
    const [bg,cl] = pal[i%pal.length];
    return `<span class="phrase" style="background:${bg};border-color:${cl};color:${cl}">${icons[t]||'🔹'} ${t.replace(/_/g,' ')} <strong>(${n})</strong></span>`;
  }).join('');
}

// ── DAMAGE MODULE (FR6) ───────────────────────────────────────────────────
function renderDamage(C) {
  const neg = C.filter(c => c.sentiment === 'negative');
  const topicMap = {};
  neg.forEach(c => {
    (c.topics||[]).forEach(t => {
      if (!topicMap[t]) topicMap[t] = { count:0, scores:[], quotes:[] };
      topicMap[t].count++;
      topicMap[t].scores.push(Math.abs(c.sentiment_score||0));
      if (topicMap[t].quotes.length < 1) topicMap[t].quotes.push(c.text);
    });
  });
  // rank by: count × avg_intensity
  const ranked = Object.entries(topicMap)
    .map(([t,v]) => ({ topic:t, score: v.count * (v.scores.reduce((a,b)=>a+b,0)/v.scores.length), count:v.count, quote:v.quotes[0]||'' }))
    .sort((a,b) => b.score-a.score).slice(0,5);

  const icons = { migration:'🚢', human_rights:'⚖️', accountability:'🔎', political:'🗳️', economy:'💷', crime:'🚔', nhs:'🏥', default:'⚠️' };
  document.getElementById('damageList').innerHTML = ranked.map((r,i) =>
    `<div class="dmg-item">
      <div class="dmg-rank">${i+1}</div>
      <div class="dmg-body">
        <div class="dmg-topic">${icons[r.topic]||icons.default} ${r.topic.replace(/_/g,' ')}</div>
        <div class="dmg-quote">"${r.quote.slice(0,90)}${r.quote.length>90?'…':''}"</div>
        <div class="dmg-meta">
          <span class="dmg-badge ${i<2?'sev-h':'sev-m'}">${i<2?'HIGH RISK':'MEDIUM'}</span>
          <span style="font-size:.67rem;color:var(--muted)">${r.count} neg. comments</span>
        </div>
      </div>
      <div class="dmg-score">${r.score.toFixed(1)}</div>
    </div>`
  ).join('') || '<div style="text-align:center;color:var(--muted);padding:16px;font-size:.8rem">No damage signals detected ✓</div>';

  // Amplifiers table — top accounts by likes on negative comments
  const ampSorted = [...neg].sort((a,b)=>(b.likes||0)-(a.likes||0)).slice(0,6);
  const platTag = { X:'ptx', Facebook:'pfb', Instagram:'pig' };
  document.getElementById('ampTable').innerHTML = ampSorted.map(c =>
    `<tr>
      <td><strong>${c.author}</strong></td>
      <td><span class="plat-tag ${platTag[c.platform]}">${c.platform}</span></td>
      <td>❤️ ${fmt(c.likes||0)}</td>
      <td style="color:var(--red);font-weight:600">${c.emotion||'–'}</td>
    </tr>`
  ).join('');
}

// ── DAMAGE TIMELINE ───────────────────────────────────────────────────────
function renderDamageTimeline() {
  const tl = D.damage_timeline || [];
  if (dmgChart) dmgChart.destroy();
  const ctx = document.getElementById('dmgChart').getContext('2d');
  const gradPos = ctx.createLinearGradient(0,0,0,200);
  gradPos.addColorStop(0,'rgba(26,122,74,.25)');
  gradPos.addColorStop(1,'rgba(26,122,74,.01)');
  const gradNeg = ctx.createLinearGradient(0,0,0,200);
  gradNeg.addColorStop(0,'rgba(192,57,43,.35)');
  gradNeg.addColorStop(1,'rgba(192,57,43,.01)');
  dmgChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: tl.map(t=>t.hour),
      datasets: [
        { label:'Total Comments', data: tl.map(t=>t.total), fill:true, borderColor:'#1a4a8a', backgroundColor: gradPos, tension:.4, borderWidth:2, pointRadius:3 },
        { label:'Negative Comments', data: tl.map(t=>t.neg_volume), fill:true, borderColor:'#c0392b', backgroundColor: gradNeg, tension:.4, borderWidth:2, pointRadius:3 }
      ]
    },
    options: {
      responsive:true, maintainAspectRatio:false,
      interaction:{ mode:'index', intersect:false },
      plugins:{
        legend:{ labels:{ color:'#6b7280', font:{size:11} } },
        tooltip:{ callbacks:{ afterBody:(items) => {
          const hr = tl[items[0].dataIndex];
          return hr && hr.event ? ['','📌 '+hr.event] : [];
        }}}
      },
      scales:{
        x:{ ticks:{color:'#9ca3af'}, grid:{color:'#f0ece4'} },
        y:{ ticks:{color:'#9ca3af'}, grid:{color:'#f0ece4'} }
      }
    }
  });
}

// ── FEED ──────────────────────────────────────────────────────────────────
function renderFeed(C) {
  const sorted = [...C].sort((a,b)=>new Date(b.timestamp)-new Date(a.timestamp));
  document.getElementById('feedCount').textContent = sorted.length + ' shown';
  const platTag = { X:'ptx', Facebook:'pfb', Instagram:'pig' };
  document.getElementById('feed').innerHTML = sorted.map(c => {
    const scoreColor = c.sentiment_score >= 0 ? 'var(--green)' : 'var(--red)';
    return `<div class="cmt ${c.sentiment}-cmt">
      <div class="cmt-hd">
        <span class="cmt-author">${c.author}</span>
        <span class="cmt-plat plat-tag ${platTag[c.platform]}">${c.platform}</span>
        ${c.toxicity ? '<span class="tox-badge">⚠ TOXIC</span>' : ''}
        <span class="cmt-time">${new Date(c.timestamp).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</span>
      </div>
      <div class="cmt-text">${c.text}</div>
      <div class="cmt-ft">
        <span class="sc ${c.sentiment}">${c.sentiment.charAt(0).toUpperCase()+c.sentiment.slice(1)}</span>
        <span class="lang-badge">${(c.language||'en').toUpperCase()}</span>
        <span style="font-size:.65rem;color:var(--muted)">🎭 ${(c.emotion||'').replace('_',' ')}</span>
        <span style="font-size:.65rem;color:var(--muted)">❤️ ${c.likes||0}</span>
        <span class="score-badge" style="color:${scoreColor};font-weight:700">Score: ${(c.sentiment_score||0).toFixed(2)}</span>
      </div>
    </div>`;
  }).join('');
}

// ── FILTER LISTENERS ──────────────────────────────────────────────────────
['timePills','platPills','toxPills'].forEach(id => {
  document.getElementById(id).addEventListener('click', e => {
    const btn = e.target.closest('button');
    if (!btn) return;
    btn.closest('.pills').querySelectorAll('.pill').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    if (btn.dataset.time) activeTime = btn.dataset.time;
    if (btn.dataset.plat) activePlat = btn.dataset.plat;
    if (btn.dataset.tox)  activeTox  = btn.dataset.tox;
    render();
  });
});

boot();
