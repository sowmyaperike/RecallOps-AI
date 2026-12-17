let data, busy=false, page="command";
const $=id=>document.getElementById(id);
const esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt=x=>Number(x).toLocaleString();
const metric=(name,value,detail,cls="")=>`<div class="metric"><div class="metric-name">${esc(name)}</div><div class="metric-value ${cls}">${esc(value)}</div><small>${esc(detail)}</small></div>`;
const pill=(text,cls="muted")=>`<span class="pill ${cls}">${esc(text)}</span>`;
function showPage(next){page=next;document.querySelectorAll(".page").forEach(p=>p.hidden=p.id!==next);document.querySelectorAll(".nav").forEach(b=>b.classList.toggle("active",b.dataset.page===next));$("pageTitle").textContent={command:"Incident command",compare:"Memory evaluation",memory:"Evidence & learning"}[next];if(next==="command"&&data)drawChart(data.current.trend);}
document.querySelectorAll(".nav").forEach(b=>b.onclick=()=>showPage(b.dataset.page));
function setBusy(value){busy=value;document.querySelectorAll("main button,main select,main input,main textarea").forEach(x=>x.disabled=value);if(!value&&data)render();}
async function api(path,body,loadingId=null,label="Running live operation…"){
 if(busy)return;
 $("error").hidden=true;
 if(loadingId)$(loadingId).innerHTML=`<div class="busy"><div class="spinner"></div>${esc(label)}</div>`;
 setBusy(true);
 try{const response=await fetch(path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body||{})});const obj=await response.json();if(!response.ok)throw new Error(obj.error||"Request failed");data=obj;render();}
 catch(error){$("error").textContent=error.message;$("error").hidden=false;}
 finally{setBusy(false);}
}
function report(a,compact=false){
 if(!a)return '<div class="empty"><div class="empty-icon">◎</div><b>Awaiting investigation</b><p>Analyze the active incident to prioritize your next action.</p></div>';
 const refs=a.evidence_refs.length?a.evidence_refs.map(x=>`M${x}`).join(", "):"None";
 return `<div class="report"><h4>Top hypothesis · not confirmed</h4><p class="hyp">${esc(a.hypothesis)}</p><p>${esc(a.summary)}</p><h4>Reasoning</h4><p>${esc(a.rationale)}</p><div class="recommend">→ ${esc(a.action_label)} ${a.action_validated?"":"(safe fallback)"}</div><h4>Evidence referenced</h4><p>${esc(refs)} · ${a.memories.length} retrieved</p>${compact?"":`<h4>Diagnostic checks</h4><ul>${a.checks.map(x=>"<li>"+esc(x)+"</li>").join("")}</ul>`}<h4>Uncertainty</h4><p>${esc(a.uncertainty)}</p><small>Model: ${esc(data.model)} · model ${a.model_time}s · recall ${a.recall_time}s</small></div>`;
}
function drawChart(trend){
 const canvas=$("chart");if(!canvas||!canvas.clientWidth)return;const dpr=window.devicePixelRatio||1,W=canvas.clientWidth,H=160;canvas.width=W*dpr;canvas.height=H*dpr;const ctx=canvas.getContext("2d");ctx.scale(dpr,dpr);const max=Math.max(10,Math.ceil(Math.max(...trend)/10)*10);const pad=35,bottom=20,top=9,usable=H-bottom-top;ctx.font="10px Segoe UI";ctx.textAlign="right";for(let i=0;i<=4;i++){let y=top+usable*i/4;ctx.strokeStyle="#293944";ctx.beginPath();ctx.moveTo(pad,y);ctx.lineTo(W-10,y);ctx.stroke();ctx.fillStyle="#8fa2af";ctx.fillText((max*(1-i/4)).toFixed(0),pad-6,y+3);}
 const points=trend.map((v,i)=>[pad+(W-pad-12)*i/Math.max(1,trend.length-1),top+usable*(1-v/max)]);
 const grad=ctx.createLinearGradient(0,top,0,H-bottom);grad.addColorStop(0,"#ff777e55");grad.addColorStop(1,"#ff777e03");ctx.beginPath();ctx.moveTo(points[0][0],H-bottom);points.forEach(p=>ctx.lineTo(...p));ctx.lineTo(points.at(-1)[0],H-bottom);ctx.closePath();ctx.fillStyle=grad;ctx.fill();ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.strokeStyle="#ff777e";ctx.lineWidth=2;ctx.stroke();ctx.fillStyle="#eaf0f4";ctx.beginPath();ctx.arc(...points.at(-1),4,0,Math.PI*2);ctx.fill();ctx.fillStyle="#8fa2af";ctx.textAlign="left";ctx.fillText("Scenario start",pad,H-4);ctx.textAlign="right";ctx.fillText("Current state",W-10,H-4);
}
function render(){
 if(!data)return;
 const s=data.current,c=s.incident,a=s.analysis;
 $("incTitle").textContent=c.id+" · "+c.title;
 $("severity").innerHTML=pill(c.severity,"red");
 $("incSymptoms").textContent=c.symptoms;
 if(!$("caseSelect").options.length)$("caseSelect").innerHTML=data.cases.map(x=>`<option value="${esc(x.id)}">${esc(x.id)} · ${esc(x.title)}</option>`).join("");
 $("caseSelect").value=c.id;
 $("serviceName").textContent=c.service+" / "+s.run_id;
 $("integrations").innerHTML=Object.entries(data.configured).map(([k,v])=>`<div class="integration"><span class="dot ${v?"on":""}"></span><div><b>${k==="groq"?"Groq":"Hindsight"}</b><small>${v?"Key configured":"Key missing"}</small></div></div>`).join("");
 let recovered=s.state!=="open";
 $("metrics").innerHTML=metric("Request errors",s.metrics[0]+"%",recovered?"After sandbox change":"Synthetic incident",recovered?"green":"red")+metric("Response latency",fmt(s.metrics[1])+" ms", "Synthetic telemetry")+metric(s.resources,s.metrics[2]+"%","Synthetic telemetry")+metric("Incident state",s.state==="verified"?"Verified":recovered?"Mitigated":"Open",s.state==="verified"?"Health check passed":"Human-supervised",s.state==="open"?"red":"green");
 $("logs").innerHTML=s.logs.map(x=>`<div class="log ${x.startsWith("ERROR")?"error":x.startsWith("WARN")?"warn":x.startsWith("ACTION")?"success":""}">${esc(x)}</div>`).join("");
 $("logCount").textContent=s.logs.length+" entries";
 $("aiBadge").textContent=a?(a.custom?"Custom advisory":a.mode+" · Completed"):"Ready";
 $("analysisBody").className=a?"":"empty";
 $("analysisBody").innerHTML=a?report(a):'<div class="empty-icon">◎</div><b>Awaiting investigation</b><p>Analyze the active incident to prioritize your next action.</p>';
 $("actions").innerHTML=s.available_actions.map(x=>`<button class="action" data-action="${esc(x.id)}" ${s.state==="verified"?"disabled":""}><b>${esc(x.label)}</b><span class="risk ${x.approval?"change":""}">${esc(x.risk)}${x.approval?" · requires approval":""}</span></button>`).join("");
 document.querySelectorAll("[data-action]").forEach(b=>b.onclick=()=>action(b.dataset.action));
 $("actionStatus").textContent=s.state==="verified"?"Health check passed":s.state==="mitigated"?"Ready to verify":"Awaiting recovery";
 $("history").innerHTML=s.actions.map(x=>`<div class="event"><b>${esc(x.label)}</b> · ${esc(x.outcome)}</div>`).join("");
 $("retainHint").textContent=s.saved?"Retained in Hindsight. Open a recurrence to test retrieval.":s.state==="verified"?"Recovery verified. Save the labeled synthetic post-mortem.":"Complete the correct change and health check before saving.";
 $("retainBtn").disabled=busy||s.state!=="verified"||s.saved;
 $("retainBtn").textContent=s.saved?"✓ Retained":"Retain in Hindsight ↗";
 $("analyzeBtn").disabled=busy||s.state!=="open"||s.actions.length>0;
 $("customBtn").disabled=busy||s.state!=="open"||s.actions.length>0;
 $("compareBtn").disabled=busy||s.state!=="open"||s.actions.length>0;
 $("compareCase").textContent=c.id+" · "+c.title;
 if(s.comparison){
  $("compareOutput").innerHTML=[["Stateless baseline",s.comparison.baseline],["Hindsight-assisted",s.comparison.assisted]].map(([title,x],i)=>`<div class="comp-card ${i?"assisted":""}"><h3>${esc(title)}</h3><div class="comp-metrics">${metric("Retrieved memories",x.memories.length,"Live retrieval")}${metric("Processing latency",x.elapsed+" s","Actual wall time")}</div>${pill(x.cause_mentioned?"Expected cause mentioned":"Expected cause not mentioned",x.cause_mentioned?"":"muted")}${report(x,true)}</div>`).join("");
 }else $("compareOutput").innerHTML='<div class="empty"><b>Stateless baseline</b><p>Waiting for a live run.</p></div><div class="empty"><b>Hindsight-assisted</b><p>Waiting for a live run.</p></div>';
 $("bankName").textContent="Bank: "+data.bank+" · tagged sandbox records";
 const rows=s.comparison?s.comparison.assisted.memories:(a?a.memories:[]);
 $("evidence").innerHTML=rows.length?rows.map((x,i)=>`<div class="evidence-card"><b>M${i+1} · Retrieved by Hindsight</b><p>${esc(x.text)}</p><code>${esc(x.id)}</code></div>`).join(""):'<div class="empty"><b>No retrieved records yet</b><p>Run a memory-assisted investigation after retaining a verified post-mortem.</p></div>';
 $("audit").innerHTML=s.events.length?s.events.map(x=>`<div class="event"><b>${esc(x.kind.toUpperCase())}</b> · ${esc(x.text)}<small>${esc(x.time)}</small></div>`).join(""):'<p class="note">No events in this run yet.</p>';
 $("customResult").innerHTML=a&&a.custom?report(a):"";
 if(page==="command")drawChart(s.trend);
}
function action(id){
 const x=data.current.available_actions.find(x=>x.id===id);if(!x||busy)return;
 if(x.approval){const dialog=$("approvalDialog");$("approvalTitle").textContent=x.label;dialog.returnValue="cancel";dialog.showModal();dialog.onclose=()=>{if(dialog.returnValue==="approve")api("/api/action",{action:id,approved:true});};}
 else api("/api/action",{action:id});
}
$("loadCase").onclick=()=>api("/api/start",{case:$("caseSelect").value});
$("resetBtn").onclick=()=>data&&api("/api/start",{case:data.current.case});
$("analyzeBtn").onclick=()=>api("/api/analyze",{memory:$("memoryToggle").checked},"analysisBody","Retrieving evidence and running Groq analysis…");
$("customBtn").onclick=()=>{const custom=$("customInput").value.trim();if(!custom)return;$("customResult").innerHTML="";api("/api/analyze",{memory:$("memoryToggle").checked,custom},"customResult","Running read-only advisory…");};
$("compareBtn").onclick=()=>api("/api/compare",{},"compareOutput","Running both live model requests. This may take a minute…");
$("retainBtn").onclick=()=>api("/api/retain",{},"history","Retaining verified sandbox post-mortem in Hindsight…");
$("downloadBtn").onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(data.current,null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download="recallops-"+data.current.run_id+".json";a.click();URL.revokeObjectURL(url);};
window.addEventListener("resize",()=>data&&page==="command"&&drawChart(data.current.trend));
fetch("/api/state").then(r=>r.json()).then(x=>{data=x;render()}).catch(e=>{$("error").textContent=e.message;$("error").hidden=false;});
