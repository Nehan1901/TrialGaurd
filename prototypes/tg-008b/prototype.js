// Disposable local concept study. All records and times below are synthetic.
const family = document.documentElement.dataset.family;
const root = document.querySelector('#app');
const zone = 'America/Los_Angeles';
const names = {Fold:'Decision brief', Interval:'Week planner', Index:'Subscription index'};
const entries = [
  {id:'fieldnotes', name:'Fieldnotes Studio', kind:'Creative tools', mark:'▥', intent:'Decide before renewal', price:'USD 12.00', cadence:'monthly', type:'Free trial', act:'Thu, Dec 3', cutoff:'Fri, Dec 4', bill:'Sat, Dec 5', buffer:'48 hours'},
  {id:'orbit', name:'Orbit Reader', kind:'Reading', mark:'◉', intent:'Cancel before renewal', price:'Price unknown', cadence:'monthly', type:'Free trial', act:'Sat, Dec 5', cutoff:null, bill:'Mon, Dec 7', buffer:'48 hours'},
  {id:'common', name:'Common Radio', kind:'Audio', mark:'≋', intent:'Continue subscription', price:'EUR 8.00', cadence:'monthly', type:'Subscription', act:'Sun, Dec 6', cutoff:null, bill:'Tue, Dec 8', buffer:'48 hours'}
];
const short = r => r.id === 'fieldnotes' ? 'Dec 3' : r.id === 'orbit' ? 'Dec 5' : 'Dec 6';
const mark = r => '<span aria-hidden="true" class="service-mark '+r.id+'">'+r.mark+'</span>';
const openRecord = r => '#detail/'+r.id;
const icon = (name) => ({sun:'◐', add:'+', back:'‹', paper:'◧'}[name]);
const action = family === 'Interval' ? 'Enter subscription' : family === 'Index' ? 'File a subscription' : 'Add subscription';
let selection = 0;
let chosenDay = 'all';
let priorRoute = '';
function nav(view) {
  return '<header><div class="navwrap"><a class="wordmark" href="#overview"><span class="logomark" aria-hidden="true"></span>TrialGuard</a><nav aria-label="Main"><a class="home-nav" href="#overview" '+(view==='overview'?'aria-current="page"':'')+'>'+names[family]+'</a><button class="theme" type="button" aria-label="Switch color theme" title="Switch color theme">'+icon('sun')+'</button><a class="button primary" href="#add"><span aria-hidden="true">+</span> '+action+'</a></nav></div></header>';
}
function footer() {
  return '<footer><a href="index.html">Compare concepts</a><span>Synthetic preview · Dec 2, 2026, 9 AM Pacific</span></footer>';
}
function facts(r) {
 const actLabel=r.id==='common'?'Buffered action time':'Recommended action';
 return '<dl class="dates"><div><dt>'+actLabel+'</dt><dd>'+r.act+' <small>Noon PST</small></dd></div><div><dt>Provider cutoff</dt><dd>'+(r.cutoff?r.cutoff+' <small>5 PM PST</small>':'Unknown')+'</dd></div><div><dt>Expected renewal</dt><dd>'+r.bill+' <small>Noon PST</small></dd></div></dl>';
}
function states(r, includeIntent=true) {
 return '<dl class="states">'+(includeIntent?'<div><dt>Your intention</dt><dd>'+r.intent+'</dd></div>':'')+'<div><dt>Cancellation</dt><dd>Unconfirmed</dd></div><div><dt>Reminders</dt><dd>Unscheduled</dd></div></dl>';
}
function risk() {
 return '<section class="risk" aria-label="Seven-day exposure"><h2>Next 7 days</h2><div><span>Known amount at risk</span><strong>USD 12.00</strong></div><div><span>Price to resolve</span><strong>1 trial</strong></div><div><span>Planned commitment</span><strong>EUR 8.00</strong></div></section>';
}
function row(r) {
 return '<a class="recordrow" href="'+openRecord(r)+'">'+mark(r)+'<span><b>'+r.name+'</b><small>'+r.intent+'</small></span><span class="trailing"><b>'+r.price+'</b><small>'+(r.id==='common'?'Renews Dec 8':'Act '+short(r))+'</small></span></a>';
}
function fold() {
 const r=entries[0];
 return '<div class="opening"><div><p class="dateline">Wednesday, December 2</p><h1>Decision brief</h1></div><span class="zone">Pacific time (PST)</span></div><div class="foldspread"><section class="lead"><div class="lead-copy"><p class="kicker"><i class="dot"></i> Next decision</p><h2>Fieldnotes<br>Studio</h2><p class="amount">USD 12.00 <span>/ month after trial</span></p><a class="button primary" href="#detail/fieldnotes">Review trial</a></div><div class="leaf"><span>Decide by</span><b>03</b><strong>December</strong><small>Thursday, noon PST</small></div></section>'+facts(r)+risk()+'</div><section class="lower"><h2>Also this week</h2>'+entries.slice(1).map(row).join('')+'</section>';
}
const events=[
 ['3','Thu','12 PM','Recommended action',0],['4','Fri','5 PM','Provider cutoff',0],
 ['5','Sat','12 PM','Expected renewal',0],['5','Sat','12 PM','Recommended action',1],
 ['6','Sun','12 PM','Buffered time · continuing',2],['7','Mon','12 PM','Expected renewal',1],['8','Tue','12 PM','Expected renewal',2]
];
function interval(){
 const groups=['3','4','5','6','7','8'].filter(d=>chosenDay==='all'||chosenDay===d);
 return '<section class="timetable-head"><p class="dateline">Week of December 2, 2026</p><h1>December <em>2–8</em></h1><div class="daystrip" aria-label="Filter by day">'+['all','2','3','4','5','6','7','8'].map((d,i)=>'<button type="button" data-day="'+d+'" aria-pressed="'+(chosenDay===d)+'"><span>'+['View','Wed','Thu','Fri','Sat','Sun','Mon','Tue'][i]+'</span><b>'+(i?d:'All')+'</b></button>').join('')+'</div></section><div class="schedulegrid"><section><div class="sectionline"><h2>'+ (chosenDay==='all'?'Week agenda':'December '+chosenDay)+'</h2><span>Pacific time (PST)</span></div>'+(!groups.length?'<p class="empty">No subscription events on Wednesday, December 2.</p>':'')+groups.map(d=>{const es=events.filter(e=>e[0]===d);return '<section class="daygroup"><h3>'+es[0][1]+' <b>'+d.padStart(2,'0')+'</b></h3><div>'+es.map(e=>{let r=entries[e[4]];return '<a class="event" href="'+openRecord(r)+'"><span class="clock">'+e[2]+'</span><span class="eventcopy"><small>'+e[3]+'</small><b>'+r.name+'</b></span><span class="eventprice">'+(e[3]==='Expected renewal'?r.price:'')+'</span></a>';}).join('')+'</div></section>';}).join('')+'</section><aside>'+risk()+'<p class="note">The agenda shows planned dates. No reminders are scheduled.</p></aside></div>';
}
function filePanel(r) {
 return '<article class="file"><div class="filetab">'+r.type+'</div><div class="filebody"><div class="filetop">'+mark(r)+'<span>'+r.kind+'</span></div><h2>'+r.name+'</h2><p class="fileprice">'+r.price+(r.id==='orbit'?'':' / month')+'</p><div class="index-intent">'+r.intent+'</div>'+facts(r)+states(r,false)+'<a class="button primary" href="'+openRecord(r)+'">Open full record</a></div></article>';
}
function cabinet(){
 return '<div class="opening"><div><p class="dateline">Wednesday, December 2</p><h1>Subscription index</h1></div><span class="zone">3 records</span></div><div class="cabinet"><section class="directory"><h2>Your records</h2><p>Ordered by action time</p><div class="tabs">'+entries.map((r,i)=>'<button type="button" data-file="'+i+'" aria-pressed="'+(i===selection)+'">'+mark(r)+'<span><b>'+r.name+'</b><small>'+(i===2?'Continuing':'Act '+short(r))+'</small></span></button>').join('')+'</div>'+risk()+'</section>'+filePanel(entries[selection])+'<details class="mobile-totals"><summary>View weekly amounts</summary>'+risk()+'</details></div>';
}
function detail(r) {
 const title=family==='Index'?'Agreement record':family==='Interval'?'Occurrence detail':'Subscription details';
 return '<a class="back" href="#overview">‹ '+names[family]+'</a><div class="detail-grid"><div class="detail-id">'+mark(r)+'<p class="dateline">'+title+' · '+r.type+'</p><h1>'+r.name+'</h1><p class="amount">'+r.price+'</p><p>'+r.cadence[0].toUpperCase()+r.cadence.slice(1)+' renewal</p></div><div class="detail-facts"><h2>Dates to know</h2><p class="zone">December 2026 · '+zone+' (PST)</p>'+facts(r)+'<p class="note">The '+r.buffer.toLowerCase()+' buffer is measured before billing. '+(r.cutoff?'The provider supplied the cutoff shown here.':'No provider cutoff has been entered.')+'</p><h2>Record status</h2>'+states(r)+'</div></div>';
}
function add(){
 return '<a class="back" href="#overview">‹ '+names[family]+'</a><div class="formgrid"><div><p class="dateline">Manual entry</p><h1>'+action+'</h1><p class="intro">Start with the provider’s billing facts. Leave the amount blank if the price is unknown.</p></div><form><label>Subscription name<input name="provider" maxlength="80" required placeholder="e.g. Fieldnotes Studio"></label><div class="fieldpair"><label>Amount (optional)<input name="amount" type="number" min="0" max="999999999" step="0.01" placeholder="Unknown"></label><label>Currency<select name="currency"><option>USD</option><option>EUR</option><option>GBP</option></select></label></div><div class="fieldpair"><label>Expected renewal<input name="date" type="datetime-local" required value="2026-12-05T12:00"></label><label>Provider cutoff (optional)<input name="cutoff" type="datetime-local"></label></div><p class="note">Example zone: America/Los_Angeles. December dates use Pacific standard time.</p><div class="fieldpair"><label>Safety buffer (hours)<input name="buffer" required type="number" min="0" max="720" value="48"></label><label>Your intention<select name="intent">'+entries.map(r=>'<option>'+r.intent+'</option>').join('')+'</select></label></div><button class="button primary" type="submit">Preview record</button><p class="note">Disposable preview. Nothing is saved or scheduled.</p><output aria-live="polite"></output></form></div>';
}
function preview(e){
 e.preventDefault();
 const f=new FormData(e.target), o=e.target.querySelector('output');
 // This study previews December 2026 only, when the fixture zone is UTC−08.
 if (![f.get('date'),f.get('cutoff')].filter(Boolean).every(v=>v.startsWith('2026-12-'))){
  o.textContent='This fixed-clock preview supports December 2026 dates.';return;
 }
 const bill=new Date(f.get('date')+'-08:00'), cutoff=f.get('cutoff')?new Date(f.get('cutoff')+'-08:00'):null;
 const fmt=d=>new Intl.DateTimeFormat('en-US',{timeZone:zone,month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'}).format(d);
 const act=new Date(Math.min(+bill-Number(f.get('buffer'))*3600000,cutoff?+cutoff:Infinity));
 o.textContent=[f.get('provider'),f.get('amount')===''?'Price unknown':f.get('currency')+' '+Number(f.get('amount')).toFixed(2),f.get('intent'),'Recommended action: '+fmt(act),'Provider cutoff: '+(cutoff?fmt(cutoff):'Unknown'),'Renewal: '+fmt(bill),'Cancellation unconfirmed. Reminders unscheduled.'].join('\n');
 o.scrollIntoView({block:'nearest'});
}
function render(){
 const [view='overview',id]=location.hash.slice(1).split('/').filter(Boolean);
 const overview={Fold:fold,Interval:interval,Index:cabinet};
 const r=entries.find(x=>x.id===id)||entries[0];
 root.innerHTML=nav(view)+'<main id="content" tabindex="-1">'+(view==='detail'?detail(r):view==='add'?add():overview[family]())+'</main>'+footer();
 document.title=(view==='detail'?r.name:view==='add'?action:names[family])+' · TrialGuard';
 root.querySelector('.theme').onclick=()=>{const el=document.documentElement;el.dataset.theme=el.dataset.theme==='dark'?'light':'dark';};
 root.querySelectorAll('[data-file]').forEach(b=>b.onclick=()=>{selection=Number(b.dataset.file);render();root.querySelector('[data-file="'+selection+'"]').focus();});
 root.querySelectorAll('[data-day]').forEach(b=>b.onclick=()=>{chosenDay=b.dataset.day;render();root.querySelector('[data-day="'+chosenDay+'"]').focus();});
 const form=root.querySelector('form');if(form){form.onsubmit=preview;form.oninput=()=>{form.querySelector('output').textContent='';};}
 if(priorRoute&&priorRoute!==location.hash){root.querySelector('main').focus();window.scrollTo(0,0);}
 priorRoute=location.hash||'#overview';
}
document.documentElement.dataset.theme=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
document.querySelector('.skip').onclick=e=>{e.preventDefault();root.querySelector('main').focus();};
window.addEventListener('hashchange',render);render();
