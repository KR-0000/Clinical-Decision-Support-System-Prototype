const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { test } = require('node:test');

// Exercise the production runtime with a minimal DOM, without publishing test hooks.
const source = fs.readFileSync('frontend/app.js', 'utf8');
const instrumented = source.slice(0, source.indexOf('  const initialJob =')) + `
  globalThis.runtime = {submitLive, requestJSON, wakeService, beginLive, cancelLive,
    snapshot:()=>({activeJobId,liveResult,liveError,liveBusy,current}),
    examples, examplePicker, loadExample};
})();`;
function harness(fetch) {
  const elements = new Map();
  const element = id => {
    if (!elements.has(id)) elements.set(id, {
      id, innerHTML:'', textContent:'', value:'', disabled:false, hidden:false, style:{setProperty(){},},dataset:{},
      classList:{add(){},remove(){},toggle(){}},
      addEventListener(){},removeEventListener(){},focus(){},setAttribute(){},removeAttribute(){},
      querySelectorAll(){return [];},querySelector(){return element('queried');},
      prepend(){},getBoundingClientRect(){return {left:0,top:0,right:100,bottom:40,width:100,height:40};},
      animate(){return {cancel(){},pause(){},play(){},playState:'finished'};},
      closest(){return null;}
    });
    return elements.get(id);
  };
  const main=element('main');
  const document={getElementById:element,querySelector:()=>element('queried'),querySelectorAll:()=>[],
    addEventListener(){},body:{dataset:{page:'entry'},classList:{add(){},remove(){},toggle(){}}},
    activeElement:element('main'),hidden:false};
  const window={addEventListener(){},scrollTo(){},print(){}};
  const context=vm.createContext({document,window,fetch,URL,URLSearchParams,FormData,AbortController,DOMException,
    Date,performance,console,setTimeout,clearTimeout,setInterval,clearInterval,innerWidth:1200,innerHeight:900,scrollY:0,
    location:{hostname:'localhost',href:'http://localhost:8767/index.html',search:''},
    history:{replaceState(){}},navigator:{},matchMedia:()=>({matches:true})});
  vm.runInContext(instrumented,context);
  return {runtime:context.runtime,main,element};
}
const json=body=>({ok:true,status:200,headers:{get:()=> 'application/json'},json:async()=>body});
const form=()=>{const data=new FormData();data.append('case_text','A synthetic clinical case with sufficient detail.');return data;};

test('both services respond before exactly one upload; real result replaces fixtures',async()=>{
  const calls=[];
  const result={patient_summary:'Actual response summary',possible_conditions:[],red_flags:[],suggested_next_steps:[],missing_information:[],urgency:'Non-urgent',clinical_note:'Returned note'};
  const {runtime,main}=harness(async(url,options)=>{
    calls.push({url,method:options.method||'GET'});
    if(url==='http://127.0.0.1:8000/health')return json({status:'ok'});
    if(url==='http://127.0.0.1:8001/health')return json({http_service:'awake'});
    if(url.endsWith('/jobs/upload'))return json({job_id:'test-001'});
    return json({status:'done',result});
  });
  await runtime.submitLive(form());
  assert.equal(calls.filter(c=>c.method==='POST').length,1);
  assert.deepEqual(calls.slice(0,2).map(c=>c.url).sort(),['http://127.0.0.1:8000/health','http://127.0.0.1:8001/health']);
  assert.equal(runtime.snapshot().current,'results');
  assert.match(main.innerHTML,/Actual response summary/);
  assert.match(main.innerHTML,/non-urgent/);
  assert.doesNotMatch(main.innerHTML,/Pneumonia/);
  runtime.cancelLive();
});

test('ambiguous upload is never automatically retried',async()=>{
  let posts=0;
  const {runtime}=harness(async(url,options)=>{
    if(options.method==='POST'){posts++;throw new TypeError('Connection lost');}
    return json(url.includes(':8001')?{http_service:'awake'}:{status:'ok'});
  });
  await runtime.submitLive(form());
  assert.equal(posts,1);assert.equal(runtime.snapshot().liveError.kind,'uncertain');
  assert.equal(runtime.snapshot().liveBusy,false);runtime.cancelLive();
});

test('concurrent submit requests are deduplicated',async()=>{
  let posts=0;
  const {runtime}=harness(async(url,options)=>{
    if(options.method==='POST'){posts++;return json({job_id:'test-002'});}
    if(url.includes('/jobs/result'))return json({status:'failed'});
    return json(url.includes(':8001')?{http_service:'awake'}:{status:'ok'});
  });
  await Promise.all([runtime.submitLive(form()),runtime.submitLive(form())]);
  assert.equal(posts,1);assert.equal(runtime.snapshot().liveError.kind,'failed');runtime.cancelLive();
});

test('loading HTML and opaque health responses cannot establish readiness',async()=>{
  const {runtime}=harness(async()=>({ok:true,headers:{get:()=> 'text/html'},json:async()=>({status:'ok'})}));
  await assert.rejects(runtime.requestJSON('/health',{},new AbortController().signal,100));
  const run=runtime.beginLive();
  await assert.rejects(runtime.wakeService('/health',body=>body.status==='ok','status',Date.now()+5,run),/Startup timed out/);
  runtime.cancelLive();
});

test('canceled request does not reach the network',async()=>{
  let requests=0;const {runtime}=harness(async()=>{requests++;return json({});});
  const controller=new AbortController();controller.abort();
  await assert.rejects(runtime.requestJSON('/health',{},controller.signal,100));assert.equal(requests,0);
});

test('browser-blocked startup stops with recovery guidance and never uploads',async()=>{
  let posts=0;
  const {runtime}=harness(async(url,options)=>{
    if(options.method==='POST')posts++;
    throw new TypeError('Failed to fetch');
  });
  await runtime.submitLive(form());
  assert.equal(posts,0);
  assert.equal(runtime.snapshot().liveBusy,false);
  assert.match(runtime.snapshot().liveError.message,/ERR_BLOCKED_BY_CLIENT/);
  runtime.cancelLive();
});

test('model strings are escaped and truthy verification strings are not trusted',async()=>{
  const result={patient_summary:'<script>alert(1)</script>',possible_conditions:[{condition:'<img src=x onerror=alert(1)>',icd10:'javascript:alert(1)',likelihood:'High',reasoning:'<b>reason</b>',icd10_verified:'true'}],red_flags:['<svg onload=alert(1)>'],suggested_next_steps:[],missing_information:[],urgency:'invented',urgency_reason:'<b>why</b>',clinical_note:'<i>note</i>'};
  const {runtime,main}=harness(async(url,options)=>{
    if(options.method==='POST')return json({job_id:'test-003'});
    if(url.includes('/jobs/result'))return json({status:'done',result});
    return json(url.includes(':8001')?{http_service:'awake'}:{status:'ok'});
  });
  await runtime.submitLive(form());
  assert.match(main.innerHTML,/&lt;script&gt;/);assert.match(main.innerHTML,/Code not verified/);
  assert.doesNotMatch(main.innerHTML,/<script>|<img src=x|href="javascript:/);
  assert.match(main.innerHTML,/urgency-banner unavailable/);runtime.cancelLive();
});

test('opaque responses are rejected',async()=>{
  const {runtime}=harness(async()=>({ok:false,status:0,type:'opaque'}));
  await assert.rejects(runtime.requestJSON('/health',{},new AbortController().signal,100));
});

test('example picker shows complete cases and cases to question side by side, without requests',()=>{
  let requests=0;
  const {runtime}=harness(async()=>{requests++;return json({});});
  const complete=runtime.examples.filter(item=>item.group==='complete');
  assert.equal(complete.length,3);assert.equal(runtime.examples.length,6);
  for(const item of complete)assert.ok(item.text.split(/\s+/).length<=80,item.label);
  const picker=runtime.examplePicker();
  assert.match(picker,/Complete cases/);assert.match(picker,/Cases with missing or wrong information/);
  assert.equal(picker.match(/data-example=/g).length,6);
  assert.equal(requests,0);
});

test('an incomplete case is reviewed with a visible warning',async()=>{
  const review=input_status=>({input_status,patient_summary:'Dizziness',possible_conditions:[],red_flags:[],suggested_next_steps:[],missing_information:['Age'],urgency:'Non-urgent',clinical_note:''});
  for(const status of ['incomplete','clinical']) {
    const {runtime,main}=harness(async(url,options)=>{
      if(options.method==='POST')return json({job_id:'incomplete-case'});
      if(url.includes('/jobs/result'))return json({status:'done',result:review(status)});
      return json(url.includes(':8001')?{http_service:'awake'}:{status:'ok'});
    });
    await runtime.submitLive(form());
    assert.equal(/This case is missing key details/.test(main.innerHTML),status==='incomplete');
    assert.equal(/Too little information to judge urgency/.test(main.innerHTML),status==='incomplete');
    assert.equal(/Urgency: Non-urgent/.test(main.innerHTML),status!=='incomplete');
    runtime.cancelLive();
  }
});

test('every standard urgency level is shown in its place on the five-level scale',async()=>{
  const levels=['Immediate','Emergent','Urgent','Semi-urgent','Non-urgent'];
  assert.deepEqual([...fs.readFileSync('app/services/ai.py','utf8').match(/URGENCY_LEVELS = \((.*)\)/)[1].matchAll(/"([^"]+)"/g)].map(m=>m[1]),levels);
  for(const [index,urgency] of levels.entries()) {
    const {runtime,main}=harness(async(url,options)=>{
      if(options.method==='POST')return json({job_id:'level'});
      if(url.includes('/jobs/result'))return json({status:'done',result:{patient_summary:'',possible_conditions:[],red_flags:[],suggested_next_steps:[],missing_information:[],urgency,urgency_reason:'<b>why</b>',clinical_note:''}});
      return json(url.includes(':8001')?{http_service:'awake'}:{status:'ok'});
    });
    await runtime.submitLive(form());
    assert.match(main.innerHTML,new RegExp(`Urgency: ${urgency}, level ${index+1} of 5`));
    assert.match(main.innerHTML,/&lt;b&gt;why&lt;\/b&gt;/);
    assert.equal(main.innerHTML.match(/<li class="current">([^<]+)/)[1],urgency);
    runtime.cancelLive();
  }
});

test('off-topic result does not fabricate urgency or diagnoses',async()=>{
  const {runtime,main}=harness(async(url,options)=>{
    if(options.method==='POST')return json({job_id:'off-topic-case'});
    if(url.includes('/jobs/result'))return json({status:'done',result:{input_status:'off_topic',clinical_note:'Please enter a clinical case.'}});
    return json(url.includes(':8001')?{http_service:'awake'}:{status:'ok'});
  });
  await runtime.submitLive(form());
  assert.match(main.innerHTML,/outside clinical scope/);
  assert.doesNotMatch(main.innerHTML,/urgency-banner|Possible conditions/);
  runtime.cancelLive();
});

test('verified badge links to NLM while ICD code remains plain text', async () => {
  const {runtime,main}=harness(async(url,options)=>{
    if(options.method==='POST')return json({job_id:'badge-test'});
    if(url.includes('/jobs/result'))return json({status:'done',result:{patient_summary:'Test',urgency:'Non-urgent',possible_conditions:[{condition:'Test',icd10:'J18.9',likelihood:'Low',reasoning:'Test',icd10_verified:true}],red_flags:[],suggested_next_steps:[],missing_information:[],clinical_note:''}});
    return json(url.includes(':8001')?{http_service:'awake'}:{status:'ok'});
  });
  await runtime.submitLive(form());
  assert.match(main.innerHTML, /ICD-10 code <span class="code">J18.9<\/span>/);
  assert.match(main.innerHTML, /verification-badge.*connect.medlineplus.gov/);
  // It must look and sound like a link that leaves the app.
  assert.match(main.innerHTML, /target="_blank" rel="noopener noreferrer"[^>]*opens in a new tab[^>]*>.*Read on MedlinePlus<svg/);
  assert.doesNotMatch(main.innerHTML, /code code-link/);
  runtime.cancelLive();
});

// The walkthrough's clock and script are plain functions, so they can be checked without a browser.
const film=vm.createContext({performance});
vm.runInContext(fs.readFileSync('frontend/walkthrough.js','utf8'),film);
const {createClock,narrationAt,LINES,DURATION}=film.CaseWalkthrough;

test('walkthrough clock pauses, seeks, resumes and stops at the end',()=>{
  let ms=0;const clock=createClock(37,()=>ms);
  assert.equal(clock.time(),0);
  clock.play();ms=5000;assert.equal(clock.time(),5);
  clock.pause();ms=60000;assert.equal(clock.time(),5);assert.equal(clock.playing,false);
  clock.play();ms=62000;assert.equal(clock.time(),7);
  clock.seek(20);assert.equal(clock.time(),20);ms=63000;assert.equal(clock.time(),21);
  clock.seek(-4);assert.equal(clock.time(),0);
  ms=999000;assert.equal(clock.time(),37);
});

test('every walkthrough sentence is short, alone and held long enough to read once',()=>{
  LINES.forEach((line,index)=>{
    const words=line.text.split(/\s+/).length;
    const settled=line.to-line.from-.8; // fades in and out over .4 seconds each
    assert.ok(words<=10,line.text);
    assert.ok(settled>=words*.3,`${line.text} is fully visible for ${settled.toFixed(1)}s`);
    assert.ok(line.to<=(LINES[index+1]?.from??DURATION));
    assert.equal(narrationAt(line.from),line.text);
  });
});

test('the walkthrough has no scene timers or network access',()=>{
  const script=fs.readFileSync('frontend/walkthrough.js','utf8');
  const styles=fs.readFileSync('frontend/walkthrough.css','utf8');
  assert.doesNotMatch(script,/setTimeout|setInterval|fetch\(|XMLHttpRequest|\.animate\(/);
  assert.doesNotMatch(styles,/animation|transition|@keyframes/);
});

test('both application pages load the walkthrough before the application',()=>{
  for(const page of ['index.html','result.html']) {
    const shell=fs.readFileSync('frontend/'+page,'utf8');
    assert.match(shell,/id="header-walkthrough"/);
    assert.match(shell,/href="walkthrough.css"/);
    assert.ok(shell.indexOf('src="walkthrough.js"')>0);
    assert.ok(shell.indexOf('src="walkthrough.js"')<shell.indexOf('src="app.js"'));
  }
});

test('walkthrough example loads the matching patient into the form',()=>{
  const {runtime,main}=harness(async()=>{throw new Error('Unexpected request');});
  runtime.loadExample(0);
  assert.match(main.innerHTML,/54-year-old woman, tired for two months/);
  assert.match(main.innerHTML,/Turn patient records into a structured case review/);
});
