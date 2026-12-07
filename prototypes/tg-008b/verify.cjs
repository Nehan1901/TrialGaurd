const {spawn}=require('node:child_process');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const base=__dirname;
fs.mkdirSync(base+'/previews',{recursive:true});
const profile=fs.mkdtempSync('/tmp/tg008b-chrome-');
const chrome=spawn(process.env.TRIALGUARD_CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',['--headless','--remote-debugging-pipe','--disable-background-networking','--disable-component-update','--disable-extensions','--disable-sync','--no-first-run','--no-default-browser-check','--user-data-dir='+profile,'about:blank'],{stdio:['ignore','ignore','pipe','pipe','pipe']});
const pending=new Map(); let buffer='',next=0;
chrome.stdio[4].on('data',chunk=>{buffer+=chunk.toString();let n;while((n=buffer.indexOf('\0'))>=0){const m=JSON.parse(buffer.slice(0,n));buffer=buffer.slice(n+1);if(pending.has(m.id)){const cb=pending.get(m.id);pending.delete(m.id);m.error?cb.reject(Error(JSON.stringify(m.error))):cb.resolve(m.result)}}});
function cmd(method,params={},sessionId){return new Promise((resolve,reject)=>{const id=++next;pending.set(id,{resolve,reject});chrome.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0')})}
const guard=setTimeout(()=>{chrome.kill();console.error('Browser timed out');process.exit(1)},90000);
(async()=>{const {targetId}=await cmd('Target.createTarget',{url:'about:blank'});const {sessionId}=await cmd('Target.attachToTarget',{targetId,flatten:true});
const send=(m,p)=>cmd(m,p,sessionId);await send('Page.enable');await send('Runtime.enable');
const evaluate=async(e)=>{const r=await send('Runtime.evaluate',{expression:e,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function open(file,hash=''){await send('Page.navigate',{url:'about:blank'});let url=pathToFileURL(base+'/'+file).href+hash;await send('Page.navigate',{url});for(let n=0;n<60;n++){if(await evaluate('location.href==='+JSON.stringify(url)+' && document.readyState==="complete"'))break;await wait(30)}await evaluate('document.fonts.ready.then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))))')}
const screen=async(name)=>{const img=await send('Page.captureScreenshot',{format:'png',fromSurface:true});fs.writeFileSync(base+'/previews/'+name+'.png',Buffer.from(img.data,'base64'))};
const mode=(width,height)=>send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
let tests=0,captures=0;
for(const c of ['fold','interval','cabinet']){
 for(const [device,w,h] of [['desktop',1440,960],['mobile',390,844],['narrow',320,800]]){
  await mode(w,h);
  for(const [v,hash] of [['overview','#overview'],['detail','#detail/fieldnotes'],['add','#add']]){
   await open(c+'.html',hash);
   await evaluate("document.documentElement.dataset.theme='light'");
   const check=await evaluate("({width:document.documentElement.scrollWidth,fonts:[...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family),title:document.title})");
   assert(check.width<=w,c+device+v+' overflow '+check.width);assert(check.fonts.length>=1,'no local font loaded');tests+=2;
   if(device!=='narrow'){await screen(c+'-'+device+'-'+v);captures++}
   if(v==='detail'){assert(await evaluate("['Thu, Dec 3','Fri, Dec 4','Sat, Dec 5','USD 12.00','Decide before renewal','Unconfirmed','Unscheduled'].every(t=>document.querySelector('main').innerText.includes(t))"),'detail facts');tests++}
   if(v==='overview'&&device==='desktop'){
    await evaluate("document.querySelector('.theme').click()");assert(await evaluate("document.documentElement.dataset.theme==='dark'"),'dark theme');await screen(c+'-dark');captures++;tests++;
    if(c==='interval'){await evaluate("document.querySelector('[data-day=\"4\"]').click()");assert(await evaluate("document.querySelectorAll('.daygroup').length===1 && document.querySelector('.eventcopy').textContent.includes('Provider cutoff')"),'day selection');tests++}
    if(c==='cabinet'){await evaluate("document.querySelector('[data-file=\"1\"]').click()");assert(await evaluate("document.querySelector('.file h2').textContent==='Orbit Reader' && document.querySelector('.fileprice').textContent==='Price unknown'"),'folder selection');tests++}
   }
   if(v==='add'&&device==='desktop'){
    await evaluate("document.querySelector('[name=provider]').value='Test trial';document.querySelector('[name=cutoff]').value='2026-12-04T17:00';document.querySelector('form').requestSubmit()");
    const o=await evaluate("document.querySelector('output').textContent");assert(o.includes('Price unknown')&&o.includes('Dec 3')&&o.includes('Dec 4')&&o.includes('Dec 5')&&o.includes('unscheduled'),'preview '+o);tests++;
   }
  }
 }
}
// Verify loaded families and keyboard entry independently of screenshot inspection.
await mode(390,844);
await open('specimens.html');
assert(await evaluate("[...document.fonts].filter(f=>f.status==='loaded').length===10"),'all ten local fonts');tests++;
for(const [file,target] of [['fold','Review trial'],['interval','All'],['cabinet','Fieldnotes Studio']]){
 await open(file+'.html','#overview');
 const labels=[];
 for(let i=0;i<12;i++){
  await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
  await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
  labels.push(await evaluate("document.activeElement.textContent.trim()"));
 }
 assert(labels.some(t=>t.includes(target)),'keyboard reaches '+target);tests++;
 assert(await evaluate("document.documentElement.scrollWidth<=390"),'keyboard flow retains viewport');tests++;
}
// A case in which the explicit provider cutoff is earlier than the buffered time.
await open('fold.html','#add');
await evaluate("document.querySelector('[name=provider]').value='Second trial';document.querySelector('[name=cutoff]').value='2026-12-02T10:00';document.querySelector('[name=amount]').value='0';document.querySelector('form').requestSubmit()");
const earlier=await evaluate("document.querySelector('output').textContent");
assert(earlier.includes('USD 0.00') && /Recommended action: Dec 2/.test(earlier),'earlier provider cutoff and true zero');tests++;
await open('fold.html','#detail/fieldnotes');
await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
assert(await evaluate("document.getAnimations().length===0"),'no nonessential motion');tests++;
console.log(tests+' browser assertions passed; '+captures+' PNG captures. Chrome '+(await cmd('Browser.getVersion')).product);
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{clearTimeout(guard);chrome.kill()})
