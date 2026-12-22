"""Render the decision track from aggregate scores alone."""
import base64
import json
from pathlib import Path


def provider_logos():
    directory = Path(__file__).with_name("public") / "decision-logos"
    return {
        path.stem: "data:image/png;base64," + base64.b64encode(path.read_bytes()).decode("ascii")
        for path in sorted(directory.glob("*.png"))
    }


STYLES = """
#kb-tabs{display:inline-flex;gap:2px;border:1px solid #354966;border-radius:8px;background:#0a1729;padding:3px;margin-left:auto;flex:none}
#kb-tabs a{padding:6px 13px;color:#a6b7d4;font:600 13px/1.4 system-ui;text-decoration:none;border-radius:5px}
#kb-tabs a[aria-current]{color:#76ebff;background:#1b405b;box-shadow:inset 0 0 0 1px #396782}
#kb-tabs a:hover{color:white}
#kb-tabs a:focus-visible{outline:2px solid #ffd166}
.kd-context,.kd-legend{display:grid;grid-template-columns:minmax(0,1fr)}
.kd-context>*,.kd-legend>*{grid-area:1/1;min-width:0}
.kd-context{align-items:start}
.kd-legend{align-items:center}
.kd-bar{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:14px;margin:0 0 14px}
.kd-bar #score-bands:not([hidden]){padding-bottom:0}
html:not([data-decisions]) .kd-judge-controls,html[data-decisions] .kd-game-controls{visibility:hidden;pointer-events:none}
html{scrollbar-gutter:stable}
#kd-sort{font:500 13px system-ui;background:#142843;color:#dcedff;border:1px solid #304867;padding:7px 11px;border-radius:6px;cursor:pointer}
#kd-switch{color:#4de3ff;text-decoration:underline;cursor:pointer;background:none;border:0;font:inherit}
.kd-judge-controls a{color:#4de3ff}
.kd-judge-controls .kd-head{min-height:36px}
.kd-legend .kd-muted{font:13px/1.5 system-ui}
@media(max-width:700px){
 .kd-bar{grid-template-columns:minmax(0,1fr);gap:10px}
 .kd-judge-controls .kd-head{gap:6px}
 .kd-judge-controls .kd-controls{gap:12px;margin:14px 0}
 .kd-legend .kd-muted{max-width:36ch}
 #kb-tabs{width:100%;box-sizing:border-box}
 #kb-tabs a{flex:1;text-align:center;padding:6px 2px}
}
#kb-decision{font:14px/1.5 system-ui,sans-serif;font-variant-numeric:tabular-nums;color:#e8f1ff}
#kb-decision [hidden],#kb-game[hidden],#kb-decision[hidden]{display:none}
.kd-head,.kd-controls{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px}
.kd-head h2{margin:0}
.kd-controls{font-size:13px;color:#a9bddc;margin:10px 0 16px}
.kd-grid{display:grid;grid-template-columns:32px minmax(190px,1fr) minmax(130px,1fr) 85px 89px 84px 20px;text-align:right;gap:14px;align-items:center;padding:13px 16px}
.kd-grid>:nth-child(-n+2){text-align:left}
.kd-tag{display:none}
#introduction.kd-intro{display:grid}
.kd-intro>span{grid-area:1/1}
.kd-grid strong{display:flex;align-items:center;gap:10px;min-width:0}
.kd-grid strong>span{min-width:0}
.kd-logo{width:34px;height:34px;object-fit:contain;flex:none;background:#fff;border-radius:7px;border:1px solid #344967}
.kd-grid strong{font:600 15px system-ui;overflow-wrap:anywhere}
.kd-grid small{display:block;color:#a1b5d4;font:12px/1.6 system-ui}
.kd-grid>span{font:14px ui-monospace,monospace;white-space:nowrap}
.kd-grid .kd-rank{color:var(--accent);font-size:13px}
.kd-grid .kd-rate{display:flex;align-items:center;gap:8px;color:var(--accent);font-weight:bold}
.kd-line{flex:1;background:#30435d;height:9px;border-radius:1px;overflow:hidden}
.kd-line span{display:block;height:100%;background:var(--accent)}
.kd-grid.kd-labels{border-inline:1px solid transparent;font:600 11px ui-monospace,monospace;letter-spacing:.06em;text-transform:uppercase;background:#172a45;color:#a6b7d4}
#kd-list{border:1px solid #314762;background:#101d33;border-radius:0 0 9px 9px;overflow:hidden}
#kd-list details+details{border-top:1px solid #293d5b}
#kd-list summary{list-style:none;cursor:pointer}
#kd-list summary::-webkit-details-marker{display:none}
#kd-list summary:hover,#kd-list details[open] summary{background:#152b48}
#kd-list details[open] .kd-arrow{transform:rotate(180deg)}
.kd-arrow{text-align:center;color:#4de3ff}
.kd-info{padding:16px 25px 20px;background:#0b182a}
.kd-break{display:grid;grid-template-columns:150px minmax(50px,1fr) repeat(3,88px);gap:10px;align-items:center;padding:4px 0;text-align:right}
.kd-break>:first-child{text-align:left;color:var(--accent)}
.kd-break .kd-line{height:7px}
.kd-muted,#kd-method p,.kd-info p{color:#a6b7d4;font-size:13px}
.kd-info p{margin:10px 0 0;overflow-wrap:anywhere}
#kd-method{margin:28px 0}
#kd-method p{margin:8px 0;max-width:92ch}
@media(max-width:940px){
 .kd-grid{grid-template-columns:25px minmax(155px,1fr) 78px 75px 73px 74px 16px;gap:8px;padding:12px 9px}
 .kd-grid .kd-line{display:none}.kd-grid .kd-rate{justify-content:end}
 .kd-break{grid-template-columns:minmax(104px,1fr) minmax(10px,1fr) repeat(3,68px)}
}
@media(max-width:660px){
 .kd-grid.kd-labels{display:none}.kd-grid{grid-template-columns:21px 1fr 1fr 1fr 16px;gap:7px}
 .kd-logo{width:27px;height:27px;border-radius:5px}
 .kd-grid strong{grid-column:2/4;font-size:14px;gap:7px}.kd-grid .kd-rate{grid-area:1/4;flex-direction:column;align-items:end;gap:2px}
 .kd-grid .kd-acc{grid-area:2/2}.kd-grid .kd-mae{grid-area:2/3}.kd-grid .kd-price{grid-area:2/4}
 .kd-grid .kd-arrow{grid-area:1/5}.kd-grid>span{font-size:13px}
 .kd-tag{display:block;color:#a6b7d4;font:11px system-ui}
 .kd-break{grid-template-columns:1fr 44px 50px 54px;gap:4px;font-size:12px}
 .kd-break .kd-line,.kd-spacer{display:none}.kd-info{padding:12px}
 .kd-controls{font-size:12px}.kd-grid small{font-size:11px}
}
"""

TABS = """
<div id="kb-tabs" role="group" aria-label="Model type">
 <a href="#games" id="kd-games">LLM</a>
 <a href="#decisions" id="kd-tab">Decision model</a>
</div>
"""
CONTROLS = """
<div class="kd-judge-controls">
 <div class="kd-head"><h2>Rarity prediction</h2>
  <select id="kd-sort" aria-label="Sort decision models">
   <option value="macro_f1">Macro F1 · highest</option>
   <option value="accuracy">Accuracy · highest</option>
   <option value="point_mae">Point error · lowest</option>
   <option value="usd">Cost · lowest</option>
  </select>
 </div>
 <div class="kd-controls"><span id="kd-callout"></span></div>
</div>
"""
CAPTION = """<div class="kd-judge-controls kd-muted">Macro F1 weights all six observed tiers equally. <a href="#kd-method">How it works</a></div>"""
HTML = """
<div id="kb-decision" hidden>
 <div id="kd-alert" style="padding:10px 14px;background:#292438;color:#ffdb8d;margin-bottom:12px;font:13px/1.5 system-ui" hidden></div>
 <div class="kd-grid kd-labels"><div>#</div><div>Model</div><div>Macro F1</div><div>Accuracy</div><div>Pt error</div><div>Cost</div><div></div></div>
 <div id="kd-list"></div>
 <div id="kd-method">
  <div id="kd-selection-method" hidden>
   <h2>Choosing an answer</h2>
   <p>Each model rated the answers listed in Krillion’s review for each question, in the same shuffled order. It saw the prompt and candidate names in groups of up to 38 (up to 114 for SubQ), with no grades, original ordering, web search or tools. The first candidate tied for the highest predicted points was submitted to Krillion.</p>
   <p>Score is the mean of 50 final game totals. Corrections count as Krillion scored them. The LLMs generated their own answers, while decision models chose from a list. Their scores measure different skills.</p>
   <p>Macro F1 gives each observed rarity tier equal weight. Accuracy counts every candidate equally. Expand a row for recall by tier. Cost covers model requests only.</p>
  </div>
  <div id="kd-legacy-method">
  <h2>Reading the predictions</h2>

  <p>Each model predicted tiers for the same 13,300 slots across 350 prompts. A request grouped 38 shuffled candidates for one prompt, each as a separate question. Raven accepted up to ten at a time. The input hid the source model, final answer corrections, points and tier. No tools or search were requested. Parallel Decisions Fast was excluded because it uses live web evidence.</p>
  <p>The main metrics cover 13,015 submitted answers, including 1,869 corrected by Krillion. Each original answer is judged against the final tier awarded. The expanded view includes accuracy with the 285 blank slots and shows tier counts across all slots.</p>
  <p>Precision asks how often the model was right when it predicted a tier. Recall asks how many actual examples of that tier it found. F1 is their harmonic mean. Macro F1 averages the six observed nonblank tiers equally, so rare tiers matter as much as Deep Cut. Predicting an unobserved tier still counts as a miss. Accuracy is the exact tier match rate. Point error is the mean absolute difference on the 0–100 scale.</p>
  <p>Intervals resample whole days 2,000 times. Costs cover gateway requests for this track. Model aliases and versioned endpoints may overlap. Each row represents the requested endpoint.</p>
  </div>
  <p id="kd-baseline"></p>
  <button type="button" id="kd-switch" hidden></button>
 </div>
</div>
"""

SCRIPT = """
<script>
(()=>{
const logos=__DECISION_LOGOS__;
const studies=__DECISION_JSON__, el=id=>document.getElementById(id);
const pct=v=>(100*v).toFixed(1)+'%', fmt=v=>v.toLocaleString('en-US');
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const colors=['#7389aa','#9bacc7','#86baff','#47dfa5','#4de3ff','#ff6578','#bf8aff','#ffd166'];
let d=studies.selection||studies, games=!!studies.selection;
const sort=el("kd-sort"), oldOptions=sort.innerHTML;
const originalCaption=document.querySelector(".kd-legend .kd-judge-controls");
const oldCaption=originalCaption.innerHTML;
const intro=el('introduction');
if(intro){
 intro.classList.add('kd-intro');
 intro.innerHTML='<span class="kd-game-controls">38 LLMs played the same 50 Daily Dives without tools or web search. Each model generated its own answers to 350 prompts.</span><span class="kd-judge-controls"></span>';
}
function configure(){
 if(intro)intro.querySelector('.kd-judge-controls').textContent=games
  ? 'Five decision models chose answers from shuffled lists with scores hidden. Each played 50 Daily Dives without tools or web search.'
  : '29 decision models predicted the rarity of 13,300 LLM answers across 350 prompts without tools or web search.';
 const complete=d.models.filter(m=>m.rank);
 sort.innerHTML=(games?'<option value="score">Score · highest</option>':'')+oldOptions;
 sort.value=games?'score':'macro_f1';
 document.querySelector('.kd-judge-controls .kd-head h2').textContent=games?'Answer selection':'Rarity prediction';
 originalCaption.innerHTML=games?'Mean final score across 50 dives. <a href="#kd-method">How it works</a>':oldCaption;
 el('kd-selection-method').hidden=!games;
 el('kd-legacy-method').hidden=games;
 el('kd-switch').hidden=!studies.selection;
 el('kd-alert').hidden=!games||!d.affected;
 if(games&&d.affected)el('kd-alert').textContent='Provisional scores include '+d.affected+' games during an archive outage. Each recorded two zeroes for listed answers. Expand a row for the affected game count.';
 el('kd-switch').textContent=games?'View original rarity predictions · 29 endpoints':'View game scores · 5 models';
 const headers=document.querySelectorAll('.kd-labels>div');
 headers[2].textContent=games?'Score / 700':'Macro F1';
 headers[3].textContent=games?'Macro F1':'Accuracy';
 headers[4].textContent=games?'Accuracy':'Pt error';
const note=el('kd-callout');
note.textContent=complete.length===d.models.length
 ? d.models.length+(d.models.length===1?' endpoint · ':' endpoints · ')+fmt(d.n_predictions)+' predictions · $'+d.cost.toFixed(2)+' total'
 : fmt(d.n_predictions)+' of '+fmt(d.models.length*d.slots)+' predictions received.';
el('kd-baseline').textContent='Always guessing Deep Cut gets '+pct(d.baseline.accuracy)+' accuracy and '+pct(d.baseline.macro_f1)+' macro F1.';
}
configure();
el('kd-switch').onclick=()=>{
 games=!games;
 d=games?studies.selection:studies;
 configure();renderDecision();
 document.querySelector('.kd-context').scrollIntoView();
};
const names={'typesafe-ai':'TypeSafe AI','nace-ai':'Nace AI','openai':'OpenAI','subquadratic':'Subquadratic','convaiinnovations':'Convai Innovations','liquid':'Liquid AI','heygen':'HeyGen','scaledown':'ScaleDown','langchain':'LangChain'};
function detail(m){
 if(!m.rank)return '<div class="kd-info">'+fmt(m.n)+' of '+fmt(d.slots)+' predictions</div>';
 const a=m.matrix;
 const tier=d.labels.map((t,i)=>{
  const actual=d.support[i],guess=a.reduce((sum,r)=>sum+r[i],0);
  const recall=actual?a[i][i]/actual:null;
  return `<div class="kd-break" style="--accent:${colors[i]}"><span>${esc(t)}</span>
    <div class="kd-line"><span style="width:${pct(recall||0)}"></span></div><span>${fmt(actual)}</span><span>${fmt(guess)}</span><span>${actual?pct(recall):'—'}</span></div>`
 }).reverse().join('');
 const awards=games&&m.awards?'<p>Game awards · '+m.awards.map((n,i)=>n?`<span style="white-space:nowrap;color:${colors[i]}">${fmt(n)} ${esc(d.labels[i])}</span>`:'').filter(Boolean).reverse().join(' · ')+'</p>':'';
 const played=games?`<p>${m.games} games · ${m.corrections} corrected answers${m.affected?" · "+m.affected+" dives during outage":""} · ${m.ties} of 350 prompts tied for top prediction · ${m.point_mae.toFixed(2)} mean absolute point error</p>`:'';
 const ci=m.ci_low==null?'':' · 95% F1 interval '+pct(m.ci_low)+'–'+pct(m.ci_high);
 return `<div class="kd-info"><div class="kd-break kd-muted"><span>Tier</span><span class="kd-spacer"></span><span>Actual</span><span>Pred.</span><span>Recall</span></div>
 ${tier}${awards}${played}<p>${fmt(m.hits)} correct ${games?'tier predictions':'nonblank · '+pct(m.all_accuracy)+' accuracy including blanks'}${ci}</p>
 <p>${esc(m.model)} · ${fmt(m.requests)} batches · ${(1000*m.api_seconds/m.requests).toFixed(0)} ms per batch · $${m.usd.toFixed(5)} total</p></div>`;
}
function renderDecision(){
 const field=el('kd-sort').value, direction=['usd','point_mae'].includes(field)?1:-1;
 const open=new Set([...document.querySelectorAll('#kd-list details[open]')].map(n=>n.dataset.model));
 el('kd-list').innerHTML=[...d.models].sort((a,b)=>a.rank&&b.rank?direction*(a[field]-b[field]):!!b.rank-!!a.rank).map(m=>{
  const lab=m.model.split('/')[0], accent=games?(m.score>=550?"#ffd166":m.score>=500?"#9d7bff":m.score>=450?"#ff5252":m.score>=400?"#4de3ff":m.score>=350?"#ff9f43":"#8fa3c4"):colors[Math.max(2,7-Math.floor((m.rank-1)*6/d.models.length))]||'#a6b7d4';
  const icon=Object.hasOwn(logos,lab)?`<img class="kd-logo" src="${logos[lab]}" width="34" height="34" alt="">`:'';
  const money=m.rank?'$'+m.usd.toFixed(3):'—';
  return `<details data-model="${esc(m.model)}" ${open.has(m.model)?'open':''} style="--accent:${accent}">
   <summary class="kd-grid"><span class="kd-rank">${m.rank||'·'}</span>
   <strong>${icon}<span>${esc(m.name)}<small>${esc(names[lab]||lab[0].toUpperCase()+lab.slice(1))}</small></span></strong>
   <span class="kd-rate"><span class="kd-tag">${games?'Score / 700':'Macro F1'}</span><span class="kd-line"><span style="width:${pct(games?m.score/700:m.macro_f1||0)}"></span></span>${games?m.score.toFixed(2):m.rank?pct(m.macro_f1):fmt(m.n)}</span>
   <span class="kd-acc"><span class="kd-tag">${games?'Macro F1':'Accuracy'}</span>${games?pct(m.macro_f1):m.rank?pct(m.accuracy):'—'}</span>
   <span class="kd-mae"><span class="kd-tag">${games?'Accuracy':'Pt error'}</span>${games?pct(m.accuracy):m.rank?m.point_mae.toFixed(2):'—'}</span>
   <span class="kd-price"><span class="kd-tag">Cost</span>${money}</span><span class="kd-arrow">⌄</span></summary>${detail(m)}</details>`
 }).join('');
}
el('kd-sort').onchange=()=>{
 const list=el('kd-list');
 if(!list.animate||window.matchMedia('(prefers-reduced-motion: reduce)').matches){
   renderDecision();
   return;
 }
 const before=new Map([...list.children].map(row=>[row.dataset.model,row.getBoundingClientRect().top]));
 renderDecision();
 const moved=[...list.children].map(row=>[row,before.get(row.dataset.model)-row.getBoundingClientRect().top]);
 for(const [row,dy] of moved){
   if(dy)row.animate([{transform:'translateY('+dy+'px)'},{transform:'translateY(0)'}],
     {duration:420,easing:'cubic-bezier(.22,.75,.25,1)'});
 }
};
function switchTrack(){
 if(location.hash==='#combined')history.replaceState(history.state,'','#games');
 const active=location.hash==='#decisions'||location.hash==='#kd-method';
 document.documentElement.toggleAttribute('data-decisions',active);
 el('kb-decision').hidden=!active; el('kb-game').hidden=active;
 for(const [id,yes] of [['kd-tab',active],['kd-games',!active]]){
  if(yes)el(id).setAttribute('aria-current','page');else el(id).removeAttribute('aria-current');
 }
 if(el('game-footer'))el('game-footer').hidden=active;
 if(el('save'))el('save').hidden=active;
 if(active&&!el('kd-list').children.length)renderDecision();
}
el('kb-tabs').addEventListener('click',event=>{
 const link=event.target.closest('a');
 if(!link||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
 event.preventDefault();
 if(location.hash!==link.hash)history.pushState(null,'',link.hash);
 switchTrack();
});
window.addEventListener('popstate',switchTrack);
window.addEventListener('hashchange',switchTrack);
switchTrack();
})();
</script>
"""


def attach(page, source, start, end):
    """Add the tabs after existing dashboard setup, preserving its original data export."""
    if not source.exists():
        return page
    page = (page.replace('<!--kd-tabs-->', TABS.strip())
            .replace('<!--kd-controls-->', CONTROLS.strip())
            .replace('<!--kd-caption-->', CAPTION))
    before, middle = page.split(start, 1)
    game, after = middle.split(end, 1)
    page = before + HTML.lstrip() + '<div id="kb-game">' + start + game + '</div>' + end + after
    page = page.replace('</style>', STYLES.lstrip() + '</style>', 1)
    raw = json.dumps(json.loads(source.read_text()), separators=(',', ':'), allow_nan=False)
    script = SCRIPT.replace('__DECISION_LOGOS__', json.dumps(provider_logos(), separators=(',', ':')))
    script = script.replace('__DECISION_JSON__', raw.replace('<', r'\u003c').replace('&', r'\u0026'))
    where = '</body>' if '</body>' in page else '</html>'
    return page.replace(where, script.lstrip() + where, 1)
