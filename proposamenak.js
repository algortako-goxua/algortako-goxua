/* Algortako Goxua — Partiduen proposamenak. No secrets persisted in browser. */
const agp = {tid:'',token:'',enabled:null,data:null,settings:[],requests:[],adminTid:'',filter:'pending',busy:false,error:'',p1:'',mid:'',date:'',time:'',loading:false};
const agpEsc = v => escapeHtml(String(v??''));
const agpTime = n => String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
const agpToday = () => new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Madrid',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const agpBtn = 'rounded-xl px-4 py-3 font-extrabold bg-[#0a3622] text-white';
const agpInput = 'w-full border border-slate-300 rounded-xl p-3 text-slate-800 bg-white font-semibold';
const agpStatus = {pending:'Onartzeke',approved:'Onartuta',rejected:'Baztertuta',cancelled:'Baliogabetuta'};
const agpColors = {pending:'bg-amber-100 text-amber-900',approved:'bg-emerald-100 text-emerald-900',rejected:'bg-red-100 text-red-800',cancelled:'bg-slate-100 text-slate-700'};
const agpMessages = {
 AG_OFFLINE:'Ez dago konexiorik. Saiatu berriro.', AG_SYNC_BUSY:'Beste aldaketa bat gordetzen ari da. Itxaron edo kargatu berriro.',
 AG_DISABLED:'Txapelketa honetan proposamenak itxita daude.', AG_BAD_PASSWORD:'Pasahitz okerra.', AG_RATE:'Saiakera gehiegi. Itxaron eta saiatu berriro.',
 AG_SESSION:'Saioa iraungi da. Sartu pasahitza berriro.', AG_TIME:'Aukeratu etorkizuneko ordu baliodun bat (30 minutuko tarteak).',
 AG_MATCH:'Partida ez dago erabilgarri.', AG_MATCH_BUSY:'Partida hau dagoeneko proposatuta edo programatuta dago.',
 AG_SLOT_BUSY:'Ordutegia hartuta dago. Aukeratu beste ordu bat.', AG_ALREADY_DECIDED:'Eskaera dagoeneko kudeatu da.',
 AG_REASON:'Idatzi baztertzearen arrazoia (1–300 karaktere).', AG_PASSWORD_REQUIRED:'Lehen aldian pasahitza ezarri behar da.',
 AG_PASSWORD_LENGTH:'Pasahitzak gutxienez 10 karaktere eta gehienez 72 byte behar ditu.', AG_HOURS:'Egiaztatu ordutegia.',
 AG_AVAIL_REQUIRED:'Lehenik, txapelketaren datak eta frontoiaren ordutegia konfiguratu.', AG_AVAIL_INVALID:'Egiaztatu txapelketaren datak eta ordutegiak.',
 AG_AVAIL_CLOSED:'Frontoi itxita dago data edo ordu horretan.', AG_AVAIL_CONFLICT:'Ordutegi berriak dagoeneko erreserbatutako partida bat ukitzen du. Lehenik, aldatu egutegiko partida edo baztertu proposamena.',
 AG_CHANGE_BUSY:'Partida honen data aldatzeko eskaera bat onartzeke dago.',
 AG_CHANGE_STALE:'Jatorrizko erreserba aldatu egin da. Berritu zerrenda eta saiatu berriro.',
 AG_CHANGE_SAME:'Aukeratu jatorrizkoaz bestelako data edo ordua.',
 AG_ADMIN:'Administratzailearen baimena behar da.', AG_TOURNAMENT:'Txapelketa ez dago erabilgarri.'
};
function agpError(e){
 const msg=String(e?.message||e); const code=Object.keys(agpMessages).sort((a,b)=>b.length-a.length).find(k=>msg.includes(k));
 if(code==='AG_SESSION'){agp.token='';agp.data=null;}
 return code?agpMessages[code]+(code==='AG_AVAIL_CONFLICT'&&msg.includes(': ')?' ('+msg.split(': ').pop()+')':''):(/agp_|schema cache|PGRST202/i.test(msg)?'Proposamenen sistema ez dago instalatuta.':'Errorea. Egiaztatu konexioa eta saiatu berriro.');
}
function agpRpc(name,args={},write=false){return window.algortaProposalRpc(name,args,write);}
function agpActive(){return appState.currentView==='proposals';}
function agpAdminActive(){return appState.currentView==='admin'&&adminSection==='proposals'&&appState.isAdmin;}
function agpRender(){if(agpActive()||agpAdminActive())renderApp();}
function agpResetSelection(){agp.p1='';agp.mid='';agp.time='';}
async function agpOpen(){
 agp.token='';agp.data=null;agp.enabled=null;agp.error='';agp.date=agpToday();agpResetSelection();
 appState.currentView='proposals';window.scrollTo(0,0);renderApp();
 try{agp.enabled=await agpRpc('agp_enabled');const active=getActiveTournament()?.id;agp.tid=agp.enabled.includes(active)?active:agp.enabled[0]||'';}
 catch(e){agp.error=agpError(e);agp.enabled=[];}
 agpRender();
}
function agpBack(){agp.token='';agp.data=null;agp.error='';appState.currentView='agenda';renderApp();window.scrollTo(0,0);}
function agpChoose(tid){agp.tid=tid;agp.token='';agp.data=null;agp.error='';agpResetSelection();agpRender();}
function agpSelectOptions(items,value){return items.map(x=>'<option value="'+agpEsc(x.id)+'" '+(x.id===value?'selected':'')+'>'+agpEsc(x.name)+'</option>').join('');}
function agpHeading(title,back){return '<div class="flex items-center gap-3"><button type="button" class="ag-player-action" onclick="'+back+'" aria-label="Itzuli">'+adminVisualIcon('back')+'</button><h1 class="font-black text-xl text-[#0a3622]">'+agpEsc(title)+'</h1></div>';}
function agpNotice(){return agp.error?'<p role="alert" class="rounded-xl bg-red-50 text-red-800 p-3 text-sm font-bold">'+agpEsc(agp.error)+'</p>':'';}
function agpRenderPublic(c){
 let html=agpHeading('Partidua proposatu','agpBack()')+agpNotice();
 if(agp.enabled===null){c.innerHTML=html+'<p class="p-4">Kargatzen…</p>';return;}
 const tournaments=agOpenTournaments().filter(t=>t.historicalOnly!==true&&agp.enabled.includes(t.id));
 if(tournaments.length&&!tournaments.some(t=>t.id===agp.tid)){agp.tid=tournaments[0].id;agp.token='';agp.data=null;}
 if(!tournaments.length){agp.token='';agp.data=null;c.innerHTML=html+'<div class="bg-white rounded-2xl border p-5">Ez dago proposamenik egiteko txapelketarik.<button onclick="agpOpen()" class="block mt-3 underline font-bold">Berritu</button></div>';return;}
 html+='<div class="bg-white rounded-2xl border p-4 space-y-3"><label class="block font-bold">Txapelketa<select '+(agp.busy?'disabled':'')+' class="'+agpInput+'" onchange="agpChoose(this.value)">'+agpSelectOptions(tournaments,agp.tid)+'</select></label>';
 if(!agp.token || !agp.data){
  html+='<form onsubmit="agpLogin(event)" class="space-y-3"><p class="text-sm text-slate-600">Antolatzaileek emandako pasahitza sartu.</p><label class="block font-bold">Pasahitza<input id="agpPassword" type="password" maxlength="72" autocomplete="off" required class="'+agpInput+'"></label><button '+(agp.busy?'disabled':'')+' class="'+agpBtn+' w-full">'+(agp.busy?'Itxaron…':'Sartu')+'</button></form></div>';
 }else{
  html+='<div class="flex items-center justify-between"><span class="text-sm text-emerald-800 font-bold">Sarbidea baimenduta</span><button class="underline text-sm font-bold" onclick="agpChoose(agp.tid)">Saioa itxi</button></div></div>';
  html+='<form onsubmit="agpSubmit(event)" class="bg-white rounded-2xl border p-4 space-y-4"><label class="block font-bold">Data<select id="agpDate" onchange="agpDateChange(this.value)" required class="'+agpInput+'"></select></label><p id="agpAvailabilityRange" class="text-sm text-slate-600"></p><div class="grid grid-cols-2 gap-3"><div class="min-w-0"><label class="font-bold text-red-700" for="agpP1">Zure izena / bikotea</label><select id="agpP1" aria-label="Zure izena" required class="'+agpInput+' text-sm" onchange="agpP1Change(this.value)"></select></div><div class="min-w-0"><label class="font-bold text-blue-700" for="agpP2">Aurkaria</label><select id="agpP2" aria-label="Aurkaria" required class="'+agpInput+' text-sm" onchange="agpMatchChange(this.value)"></select></div></div><p id="agpStage" class="text-center text-sm text-slate-600"></p><label class="block font-bold text-center">Ordua<select id="agpTime" required class="'+agpInput+' text-center" onchange="agp.time=this.value"></select></label><p id="agpSlotInfo" class="text-xs text-slate-500">30 minutuko tarteak · Hartuta dauden orduak ezin dira aukeratu.</p><button '+(agp.busy?'disabled':'')+' class="w-full bg-[#d92b2b] text-white rounded-xl p-3 font-extrabold">'+(agp.busy?'Bidaltzen…':'Proposatu')+'</button></form>';
  html+='<div class="flex items-center justify-between"><h2 class="font-black text-lg text-[#0a3622]">Partiduen proposamenak</h2><button class="underline text-sm font-bold" onclick="agpRefreshPublic(true)">Berritu</button></div><div id="agpPublicRows">'+agpRows(agp.data.requests,false)+'</div>';
 }
 c.innerHTML='<section class="max-w-3xl mx-auto space-y-4">'+html+'</section>';
 if(agp.data&&agp.token)agpUpdateChoices();
}
async function agpLogin(event){
 event.preventDefault();if(agp.busy)return;const pw=document.getElementById('agpPassword').value,tid=agp.tid;
 agp.busy=true;agp.error='';agpRender();
 try{const data=await agpRpc('agp_login',{p_tid:tid,p_password:pw});if(!agpActive()||agp.tid!==tid)return;agp.token=data.token;agp.date='';await agpRefreshPublic(false);}
 catch(e){agp.error=agpError(e);}finally{agp.busy=false;agpRender();}
}
async function agpRefreshPublic(redraw){
 if(!agpActive()||!agp.token||agp.loading)return;agp.loading=true;
 const token=agp.token,tid=agp.tid;
 try{const data=await agpRpc('agp_list_v2',{p_tid:tid,p_token:token,p_admin:false});if(!agpActive()||agp.token!==token||agp.tid!==tid)return;agp.data=data;
 if(redraw){agp.error='';agpRender();}
 else if(document.getElementById('agpPublicRows')){document.getElementById('agpPublicRows').innerHTML=agpRows(data.requests,false);agpUpdateChoices();}
 }catch(e){if(agp.token===token){agp.error=agpError(e);if(!agp.token||redraw)agpRender();}}
 finally{agp.loading=false;}
}
function agpSlotLabel(slot){const x=String(slot||'');return agavDateLabel(x.slice(0,10))+' · '+x.slice(11,16);}
function agpParticipants(){
 const map=new Map();for(const m of agp.data?.matches||[]){map.set(m.p1_id,m.p1_name);map.set(m.p2_id,m.p2_name);}
 return [...map].map(([id,name])=>({id,name})).sort((a,b)=>a.name.localeCompare(b.name,'eu'));
}
function agpP1Change(value){agp.p1=value;agp.mid='';agpUpdateChoices();}
function agpMatchChange(value){agp.mid=value;agpUpdateChoices();}
function agpDateChange(value){agp.date=value;agp.time='';agpUpdateChoices();}
function agpUpdateChoices(){
 const p1=document.getElementById('agpP1'),p2=document.getElementById('agpP2'),time=document.getElementById('agpTime');
 if(!p1||!p2||!time||!agp.data)return;
 const first=agpParticipants();
 if(!first.some(x=>x.id===agp.p1)){agp.p1='';agp.mid='';}
 p1.innerHTML='<option value="">Hautatu</option>'+agpSelectOptions(first,agp.p1);
 const choices=(agp.data.matches||[]).filter(m=>agp.p1&&(m.p1_id===agp.p1||m.p2_id===agp.p1)).map(m=>({id:m.id,name:(m.p1_id===agp.p1?m.p2_name:m.p1_name)+' · '+m.stage+(m.reservation_id?' · Aldatzeko':'')})).sort((a,b)=>a.name.localeCompare(b.name,'eu'));
 if(!choices.some(x=>x.id===agp.mid))agp.mid='';
 p2.innerHTML='<option value="">Hautatu</option>'+agpSelectOptions(choices,agp.mid);p2.disabled=!agp.p1;
 const m=agp.data.matches.find(x=>x.id===agp.mid);document.getElementById('agpStage').textContent=m?(m.stage+(m.reservation_id?' · Oraingo data: '+agpSlotLabel(m.old_slot):'')):(!agp.data.matches.length?'Ez dago proposatzeko partidarik.':'');
 const now=agavNow();
 const avail=agp.data.availability;
 const dateSelect=document.getElementById('agpDate');
 const range=document.getElementById('agpAvailabilityRange');
 const info=document.getElementById('agpSlotInfo');
 const days=agavDayList(avail,agp.data.occupied||[],now);
 if(!days.some(d=>d.date===agp.date)){
  agp.date=days.find(d=>d.free)?.date||'';
  agp.time='';
 }
 if(dateSelect){
  dateSelect.innerHTML='<option value="">Hautatu data</option>'+days.map(d=>'<option value="'+d.date+'" '+(d.free?'':'disabled')+' '+(d.date===agp.date?'selected':'')+'>'+agpEsc(agavDateLabel(d.date))+(d.closed?' · Itxita':d.free?'':' · Hartuta')+'</option>').join('');
  dateSelect.disabled=!days.some(d=>d.free);
 }
 if(range)range.textContent=avail?.start&&avail?.end?'Txapelketa: '+agavDateLabel(avail.start)+' – '+agavDateLabel(avail.end):'Ez dago ordutegirik konfiguratuta.';
 const window=agavWindow(avail,agp.date);
 const slots=agavSlots(avail,agp.date,agp.data.occupied||[],now);
 let opts='<option value="">Hautatu ordua</option>',valid=false;
 for(const slot of slots){
  if(slot.hm===agp.time&&slot.free)valid=true;
  opts+='<option value="'+slot.hm+'" '+(slot.free?'':'disabled')+' '+(slot.hm===agp.time&&slot.free?'selected':'')+'>'+slot.hm+(slot.taken?' · Hartuta':slot.past?' · Igarota':'')+'</option>';
 }
 if(!valid)agp.time='';
 time.innerHTML=opts;time.disabled=!slots.some(s=>s.free);
 if(info)info.textContent=!agp.date?'Ez dago data librerik.':!window?'Frontoi itxita.':!slots.some(s=>s.free)?'Ez dago ordu librerik. Aukeratu beste data bat.':'Frontoiaren ordutegia: '+agpTime(window.start)+'–'+agpTime(window.end)+' · 30 min.';

}
async function agpSubmit(e){
 e.preventDefault();if(agp.busy||!agp.token||!agp.mid||!agp.date||!agp.time)return;
 if(!agOpenTournaments().some(t=>t.id===agp.tid)){agp.token='';agp.data=null;agpRender();return;}
 const match=agp.data?.matches?.find(m=>m.id===agp.mid);
 if(!match){agp.error=agpMessages.AG_MATCH;agpRender();return;}
 const args={p_tid:agp.tid,p_token:agp.token,p_match:agp.mid,p_date:agp.date,p_time:agp.time};
 const changing=!!match.reservation_id;
 if(changing){
  const msg='Partida honek data bat dauka. Aldaketa proposatu?\n\n'+match.p1_name+' – '+match.p2_name+
   '\nOraingo data: '+agpSlotLabel(match.old_slot)+'\nData berria: '+agpSlotLabel(agp.date+'T'+agp.time)+
   '\n\nAdministratzaileak onartzen duenean bakarrik aldatuko da data eta aurreko ordutegia libre geratuko da.';
  if(!confirm(msg))return;
  args.p_request=match.reservation_id;args.p_old_slot=match.old_slot;
 }
 agp.busy=true;agp.error='';agpRender();
 try{await agpRpc(changing?'agp_change_submit':'agp_submit',args);agpResetSelection();showToast(changing?'Data aldatzeko eskaera bidali da.':'Proposamena bidali da.');}
 catch(e){agp.error=agpError(e);}
 finally{if(agp.token)await agpRefreshPublic(false);agp.busy=false;agpRender();}
}
function agpRows(rows,admin){
 // En público mostrar una sola ficha vigente por partido; el historial completo
 // de cambios aprobados queda en administración.
 rows=(rows||[]).filter(r=>!(r.change_pending&&(!admin||r.status==='pending'))&&(admin||r.kind!=='change'||r.status!=='approved'));
 if(!rows.length)return '<div class="bg-white border rounded-xl p-5 text-slate-500 text-sm text-center">Ez dago proposamenik.</div>';
 let prev='';return rows.map(r=>{
  const day=String(r.slot).slice(0,10),hm=String(r.slot).slice(11,16);
  const header=!admin&&day!==prev?'<h3 class="font-extrabold text-sm mt-4 mb-2">'+agpEsc(formatCalendarDateHeading(day))+'</h3>':'';prev=day;
  const change=r.kind==='change';
  const actions=admin&&r.status==='pending'?'<div class="grid grid-cols-2 gap-2 mt-3"><button '+(agp.busy?'disabled':'')+' class="'+agpBtn+'" onclick="agpDecide(\''+agpEsc(r.id)+'\',true)">Onartu</button><button '+(agp.busy?'disabled':'')+' class="rounded-xl bg-red-600 text-white font-bold p-3" onclick="agpReject(\''+agpEsc(r.id)+'\')">Baztertu</button></div>':'';
  return header+'<article class="bg-white border border-slate-200 rounded-xl p-4 mb-2"><div class="flex items-center justify-between gap-2"><span class="font-black text-[#0a3622]">'+(admin?agpEsc(day)+' · ':'')+agpEsc(hm)+'</span><span class="text-xs font-bold rounded-full px-2 py-1 '+(agpColors[r.status]||'')+'">'+agpEsc(agpStatus[r.status]||r.status)+'</span></div>'+(change?'<p class="font-extrabold text-sm text-[#0a3622] mt-2">Data aldatzeko eskaera</p><div class="mt-1 text-sm text-slate-600"><div>Jatorrizko data: '+agpEsc(agpSlotLabel(r.old_slot))+' ('+agpEsc(agpStatus[r.old_status]||r.old_status)+')</div><div class="font-bold text-[#0a3622]">Data berria: '+agpEsc(agpSlotLabel(r.slot))+'</div></div>':'')+'<div class="font-bold mt-2 break-words"><span class="text-red-700">'+agpEsc(r.p1_name)+'</span> · <span class="text-blue-700">'+agpEsc(r.p2_name)+'</span></div><p class="text-xs text-slate-500 mt-1">'+(admin?agpEsc(r.tournament_name)+' · ':'')+agpEsc(r.stage)+'</p>'+(admin?'<p class="text-xs text-slate-500">Eskaera: '+agpEsc(new Date(r.created_at).toLocaleString('eu-ES',{timeZone:'Europe/Madrid'}))+'</p>':'')+(r.reason?'<p class="text-sm text-red-800 mt-2 break-words">Arrazoia: '+agpEsc(r.reason)+'</p>':'')+actions+'</article>';
 }).join('');
}
function agpOpenTournamentSettings(){if(!appState.isAdmin||settingsTournament()?.historicalOnly===true)return;const id=settingsTournament()?.id;closeModal('settingsModal');agpAdminOpen(id);}
async function agpAdminOpen(tid){
 agp.adminTid=tid||getActiveTournament()?.id||'';agp.filter='pending';agp.error='';agp.settings=[];agp.requests=[];agp.adminReady=false;
 adminGo('proposals');await agpRefreshAdmin();
}
async function agpRefreshAdmin(){
 if(!agpAdminActive())return;
 try{const [settings,list]=await Promise.all([agpRpc('agp_settings'),agpRpc('agp_list_v2',{p_tid:'',p_token:'',p_admin:true})]);if(!agpAdminActive())return;agp.settings=settings;agp.requests=list.requests;agp.adminReady=true;agPendingFromRows(list.requests);}
 catch(e){agp.error=agpError(e);}
 agpRender();
}
function agpHourOptions(start,end,step,value){let h='';for(let n=start;n<=end;n+=step)h+='<option value="'+n+'" '+(n===value?'selected':'')+'>'+agpTime(n)+'</option>';return h;}
function agpRenderAdmin(c){
 const head=agpHeading('Partiduen proposamenak',"adminGo('')");
 if(!agp.adminReady){c.innerHTML=head+agpNotice()+'<p class="p-4">Kargatzen…</p><button class="'+agpBtn+'" onclick="agpRefreshAdmin()">Berritu</button>';return;}
 const eligible=appState.tournaments.filter(t=>t.historicalOnly!==true);
 if(!eligible.some(t=>t.id===agp.adminTid))agp.adminTid=eligible[0]?.id||'';
 const s=agp.settings.find(x=>x.tid===agp.adminTid);
 const t=appState.tournaments.find(t=>t.id===agp.adminTid);
 const av=t?.availability;
 const pending=agp.requests.filter(r=>r.status==='pending'&&!r.change_pending).length;
 const rows=agp.requests.filter(r=>agp.filter==='all'||r.status===agp.filter);
 c.innerHTML='<section class="max-w-3xl mx-auto space-y-4">'+head+agpNotice()+'<form class="bg-white rounded-2xl border p-4 space-y-3" onsubmit="agpSaveConfig(event)"><h2 class="font-black text-[#0a3622]">Ezarpenak</h2><label class="block font-bold">Txapelketa<select class="'+agpInput+'" onchange="agp.adminTid=this.value;agpRender()">'+agpSelectOptions(eligible,agp.adminTid)+'</select></label><label class="flex items-center gap-2 font-bold"><input id="agpEnable" type="checkbox" '+(s?.enabled?'checked':'')+'> Proposamenak aktibatu</label><label class="block font-bold">Pasahitza<input id="agpNewPassword" class="'+agpInput+'" type="password" autocomplete="new-password" minlength="10" maxlength="72" placeholder="'+(s?'Hutsik: mantendu oraingoa':'Gutxienez 10 karaktere')+'"></label><div class="rounded-xl bg-slate-50 p-3 text-sm text-slate-700">'+(av?.start&&av?.end?'Frontoiaren erabilgarritasuna: <strong>'+agpEsc(agavDateLabel(av.start))+' – '+agpEsc(agavDateLabel(av.end))+'</strong>':'<strong>Frontoiaren erabilgarritasuna ez dago konfiguratuta.</strong>')+'<p class="mt-1">Txapelketaren engranajean datak, asteko ordutegia eta salbuespenak ezarri.</p><button type="button" onclick="agavOpenFromAdmin()" class="text-[#0a3622] underline font-bold mt-2">Frontoiaren erabilgarritasuna editatu</button></div><p class="text-xs text-slate-500">30 minutuko tarteak. Pasahitza aldatzeak aurreko saioak itxiko ditu.</p><button '+(agp.busy||!agp.adminTid?'disabled':'')+' class="'+agpBtn+' w-full">Gorde ezarpenak</button></form><div class="flex justify-between items-center"><h2 class="font-black text-lg text-[#0a3622]">Eskaerak · '+pending+' onartzeke</h2><button class="underline font-bold text-sm" onclick="agpRefreshAdmin()">Berritu</button></div><select aria-label="Egoera" class="'+agpInput+'" onchange="agp.filter=this.value;agpRender()">'+Object.entries({...agpStatus,all:'Guztiak'}).map(([v,n])=>'<option value="'+v+'" '+(agp.filter===v?'selected':'')+'>'+n+'</option>').join('')+'</select>'+agpRows(rows,true)+'</section>';
}
async function agpSaveConfig(e){
 e.preventDefault();if(!agpAdminActive()||agp.busy||!appState.tournaments.some(t=>t.id===agp.adminTid&&t.historicalOnly!==true))return;
 const args={p_tid:agp.adminTid,p_enabled:document.getElementById('agpEnable').checked,p_password:document.getElementById('agpNewPassword').value,p_start:0,p_end:1440};
 agp.busy=true;agp.error='';agpRender();
 try{await agpRpc('agp_config',args);showToast('Ezarpenak gordeta.');}
 catch(e){agp.error=agpError(e);}
 finally{agp.busy=false;await agpRefreshAdmin();}
}
function agpReject(id){const reason=prompt('Baztertzeko arrazoia (pilotari guztiek ikusiko dute):');if(reason===null)return;if(!reason.trim()||reason.length>300){agp.error=agpMessages.AG_REASON;agpRender();return;}agpDecide(id,false,reason);}
async function agpDecide(id,accept,reason=''){
 if(!agpAdminActive()||agp.busy)return;
 const changing=agp.requests.find(r=>r.id===id)?.kind==='change';
 if(accept&&!confirm(changing?'Data berria egutegi ofizialean gorde eta aurreko ordutegia askatu?':'Partida egutegi ofizialean gehitu?'))return;
 agp.busy=true;agp.error='';agpRender();
 try{await agpRpc(changing?'agp_change_decide':'agp_decide',{p_id:id,p_accept:accept,p_reason:reason},accept);showToast(changing?(accept?'Data aldatu da.':'Aldaketa baztertuta. Jatorrizko data mantendu da.'):(accept?'Partida onartuta.':'Proposamena baztertuta.'));}
 catch(e){agp.error=agpError(e);}
 finally{agp.busy=false;await agpRefreshAdmin();}
}
function agpCalendarDisplay(ev,t){
 if(!ev.matchId||ev.score1!=null||ev.score2!=null)return ev;
 const match=[...(t.matches||[]),...Object.values(t.playoffs||{}).flatMap(b=>(b.rounds||[]).flatMap(r=>r.matches||[]))].find(m=>m.id===ev.matchId&&m.p1Id===ev.p1Id&&m.p2Id===ev.p2Id);
 return match?{...ev,score1:match.score1,score2:match.score2}:ev;
}
// Refresh statuses without re-rendering the password or proposal form.
setInterval(()=>{if(document.visibilityState==='visible'&&agpActive()&&agp.token&&!agp.busy)agpRefreshPublic(false);},15000);

// Availability — dates and minute intervals in Algorta local time (Europe/Madrid).
const agavDays=['Astelehena','Asteartea','Asteazkena','Osteguna','Ostirala','Larunbata','Igandea'];
const agavFull=()=>({start:0,end:1440});
const agavDefault=()=>({start:'',end:'',week:Array.from({length:7},agavFull),exceptions:{}});
const agavNow=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Madrid',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date()).replace(' ','T');
const agavDateMs=d=>Date.parse(d+'T00:00:00Z');
const agavIsoDate=ms=>new Date(ms).toISOString().slice(0,10);
function agavDateLabel(d){
 if(!d)return '';
 const ms=agavDateMs(d);
 if(!Number.isFinite(ms))return String(d);
 return agavDays[(new Date(ms).getUTCDay()+6)%7]+' · '+d.slice(8,10)+'/'+d.slice(5,7)+'/'+d.slice(0,4);
}
function agavDateValid(d){return /^\d{4}-\d{2}-\d{2}$/.test(d||'')&&Number.isFinite(agavDateMs(d))&&agavIsoDate(agavDateMs(d))===d;}
function agavWindow(a,date){
 if(!a||!agavDateValid(date)||date<a.start||date>a.end)return null;
 if(Object.prototype.hasOwnProperty.call(a.exceptions||{},date))return a.exceptions[date];
 return a.week?.[(new Date(agavDateMs(date)).getUTCDay()+6)%7]||null;
}
function agavSlots(a,date,occupied=[],now=agavNow()){
 const w=agavWindow(a,date);if(!w)return [];
 const busy=occupied.map(x=>Date.parse(String(x).replace(' ','T').replace(/Z$/,'')+'Z')).filter(Number.isFinite);
 const result=[];
 for(let n=w.start;n+30<=w.end;n+=30){
  const hm=agpTime(n),stamp=date+'T'+hm,ms=Date.parse(stamp+':00Z');
  const taken=busy.some(x=>Math.abs(x-ms)<1800000),past=stamp<=now;
  result.push({hm,taken,past,free:!taken&&!past});
 }
 return result;
}
function agavDayList(a,occupied=[],now=agavNow()){
 if(!a||!agavDateValid(a.start)||!agavDateValid(a.end))return [];
 const s=Math.max(agavDateMs(a.start),agavDateMs(now.slice(0,10))),e=agavDateMs(a.end);
 if(e-s>730*86400000)return [];
 const out=[];
 for(let t=s;t<=e;t+=86400000){
  const date=agavIsoDate(t),closed=!agavWindow(a,date);
  out.push({date,closed,free:!closed&&agavSlots(a,date,occupied,now).some(s=>s.free)});
 }
 return out;
}
function agavCanonical(a){
 if(!a)return null;
 return {start:a.start,end:a.end,week:(a.week||[]).map(w=>w?{start:w.start,end:w.end}:null),exceptions:Object.fromEntries(Object.entries(a.exceptions||{}).sort(([a],[b])=>a.localeCompare(b)).map(([d,w])=>[d,w?{start:w.start,end:w.end}:null]))};
}
function agavEqual(a,b){return JSON.stringify(agavCanonical(a))===JSON.stringify(agavCanonical(b));}
function agavWindowInputs(w){
 const current=w||agavFull();
 return '<div class="flex flex-wrap gap-2 items-center"><label class="flex items-center gap-1 text-xs font-bold"><input data-av-open type="checkbox" '+(w?'checked':'')+' onchange="agavToggle(this)"> Irekita</label><div class="flex flex-1 items-center gap-1 min-w-[140px]"><select data-av-start aria-label="Hasiera ordua" class="min-w-0 flex-1 border rounded-lg p-2 text-xs" '+(w?'':'disabled')+'>'+agpHourOptions(0,1410,30,current.start)+'</select><span class="text-xs">–</span><select data-av-end aria-label="Amaiera ordua" class="min-w-0 flex-1 border rounded-lg p-2 text-xs" '+(w?'':'disabled')+'>'+agpHourOptions(30,1440,30,current.end)+'</select></div></div>';
}
function agavToggle(input){
 const row=input.closest('[data-av-row]');
 row.querySelector('[data-av-start]').disabled=!input.checked;
 row.querySelector('[data-av-end]').disabled=!input.checked;
}
function agavExceptionRow(date,w){
 return '<div data-av-row data-av-exception class="rounded-xl border bg-white p-3 space-y-2"><div class="flex items-center gap-2"><input data-av-date type="date" aria-label="Salbuespenaren data" class="min-w-0 flex-1 border rounded-lg p-2 text-sm" value="'+agpEsc(date)+'"><button type="button" class="text-red-700 font-bold px-2" aria-label="Salbuespena ezabatu" onclick="this.closest(\'[data-av-exception]\').remove()">×</button></div>'+agavWindowInputs(w)+'</div>';
}
function agavRenderEditor(id,saved){
 const c=document.getElementById(id);if(!c)return;
 const a=saved||agavDefault();
 c.dataset.avExisting=saved?'1':'0';
 c.innerHTML='<details class="rounded-xl border border-slate-200 bg-slate-50 p-3" ><summary class="font-extrabold text-sm text-[#0a3622] cursor-pointer">Frontoiaren erabilgarritasuna '+(saved?'<span class="text-xs text-emerald-700">✓</span>':'')+'</summary><div class="space-y-4 mt-3"><p class="text-xs text-slate-600">Partiduen proposamenak aktibatzeko, konfiguratu txapelketaren datak eta frontoiaren ordutegia. Geroago ere aldatu daiteke.</p><div class="grid grid-cols-2 gap-2"><label class="min-w-0 text-xs font-bold">Hasiera data<input data-av-first type="date" value="'+agpEsc(a.start)+'" class="w-full border rounded-lg p-2 text-sm"></label><label class="min-w-0 text-xs font-bold">Amaiera data<input data-av-last type="date" value="'+agpEsc(a.end)+'" class="w-full border rounded-lg p-2 text-sm"></label></div><div><h4 class="text-sm font-extrabold mb-2">Asteko ordutegia</h4><p class="text-xs text-slate-500 mb-2">Desmarkatu Irekita egun osoa ixteko. Lehenetsita egun osoa zabalik dago; egokitu ordutegiak. Amaiera ordua azken partidaren bukaera da.</p><div class="space-y-2">'+agavDays.map((name,i)=>'<div data-av-row data-av-week="'+i+'" class="bg-white border rounded-xl p-2 space-y-1"><strong class="text-xs">'+name+'</strong>'+agavWindowInputs(a.week[i])+'</div>').join('')+'</div><button type="button" class="mt-2 text-xs font-bold underline text-[#0a3622]" onclick="agavCopyMonday(this)">Asteleheneko ordutegia egun guztietan kopiatu</button></div><div><h4 class="font-extrabold text-sm mb-1">Salbuespenak</h4><p class="text-xs text-slate-500 mb-2">Egun jakin bat itxi edo ordutegi berezia jarri. Salbuespenak asteko ordutegiaren gainetik daude.</p><div data-av-exceptions class="space-y-2">'+Object.entries(a.exceptions||{}).sort(([a],[b])=>a.localeCompare(b)).map(([date,w])=>agavExceptionRow(date,w)).join('')+'</div><button type="button" class="w-full mt-2 rounded-lg bg-[#0a3622] text-white text-xs font-bold p-2" onclick="agavAddException(this)">+ Salbuespena gehitu</button></div></div></details>';
}
function agavCopyMonday(btn){
 const c=btn.closest('details'),rows=[...c.querySelectorAll('[data-av-week]')],first=rows[0];
 for(const row of rows.slice(1)){
  const open=row.querySelector('[data-av-open]');
  open.checked=first.querySelector('[data-av-open]').checked;
  row.querySelector('[data-av-start]').value=first.querySelector('[data-av-start]').value;
  row.querySelector('[data-av-end]').value=first.querySelector('[data-av-end]').value;
  agavToggle(open);
 }
}
function agavAddException(btn){
 const c=btn.closest('details'),list=c.querySelector('[data-av-exceptions]');
 list.insertAdjacentHTML('beforeend',agavExceptionRow('',null));list.lastElementChild.querySelector('[data-av-date]').focus();
}
function agavReadWindow(row){
 if(!row.querySelector('[data-av-open]').checked)return null;
 const start=Number(row.querySelector('[data-av-start]').value),end=Number(row.querySelector('[data-av-end]').value);
 if(!Number.isInteger(start)||!Number.isInteger(end)||start<0||end>1440||start%30||end%30||end-start<30)throw Error('Egiaztatu ordutegia: hasiera eta amaiera (gutxienez 30 minutu).');
 return {start,end};
}
function agavReadEditor(id){
 const c=document.getElementById(id);if(!c)return null;
 const start=c.querySelector('[data-av-first]').value,end=c.querySelector('[data-av-last]').value;
 const week=[...c.querySelectorAll('[data-av-week]')].map(agavReadWindow);
 const rows=[...c.querySelectorAll('[data-av-exception]')];
 if(!start&&!end&&!rows.length&&c.dataset.avExisting!=='1'&&week.every(w=>w?.start===0&&w?.end===1440))return null;
 const fail=m=>{c.querySelector('details').open=true;throw Error(m);};
 if(!agavDateValid(start)||!agavDateValid(end)||start>end||agavDateMs(end)-agavDateMs(start)>730*86400000)fail('Hasiera eta amaiera datak egiaztatu (gehienez 731 egun).');
 const exceptions={};
 for(const row of rows){
  const d=row.querySelector('[data-av-date]').value;
  if(!agavDateValid(d)||d<start||d>end)fail('Salbuespenaren data txapelketaren barruan egon behar da.');
  if(Object.prototype.hasOwnProperty.call(exceptions,d))fail('Salbuespen hori dagoeneko gehituta dago.');
  try{exceptions[d]=agavReadWindow(row);}catch(e){fail(e.message);}
 }
 return agavCanonical({start,end,week,exceptions});
}

function agavOpenFromAdmin(){if(!appState.isAdmin||!agp.adminTid)return;appState.activeTournamentId=agp.adminTid;openTournamentSettingsModal();}
