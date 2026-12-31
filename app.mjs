import {renderDraw} from './draw.mjs?v=1.0.10'
import {advice} from './coach.mjs?v=1.0.10';
import {W,initial,newState,legal,advance,outcome,square,notation,evaluate,play,key} from './engine.mjs?v=1.0.10';
import {lessons} from './lessons.mjs?v=1.0.10';
const VERSION='1.0.10', STORAGE='damas-escola-v1', $=id=>document.getElementById(id);
const names=['Iniciante absoluto','Iniciante','Casual','Intermediário','Intermediário avançado','Avançado','Especialista','Máximo'];
let data={prefs:{level:3,mode:'ai',speed:'normal'},games:[],done:[],current:null};
try{const saved=JSON.parse(localStorage.getItem(STORAGE),(field,value)=>field!=='grade'?value:value==='Erro'?'Ruim':value==='Erro grave'?'Muito ruim':value);if(saved)data={...data,...saved,prefs:{...data.prefs,...saved.prefs}}}catch{}
const save=()=>{try{localStorage.setItem(STORAGE,JSON.stringify(data))}catch{}};
let state=newState(),trail=[],selected=[],flip=false,analysis=null,last=[],lesson=null,lessonMoves=0,worker=null,serial=0,thinking=false,finished=false,tab='game',reviewing=false,animationPath=[],aiTimer=null,animationHandle=null;
let mode=data.prefs.mode,level=+data.prefs.level,speed=['fast','normal','slow'].includes(data.prefs.speed)?data.prefs.speed:'normal';
$('level').replaceChildren(...names.map((n,i)=>new Option((i+1)+' · '+n,i+1)));
$('level').value=level;$('mode').value=mode;$('speed').value=speed;
function prefs(){data.prefs={...data.prefs,mode,level,speed};save()}
function persist(){if(lesson===null&&!reviewing){data.current={state,trail,last,finished,mode};save()}}
function say(t){$('feedback').textContent=t}
function stop(){cancelTutor();serial++;if(worker)worker.terminate();worker=null;clearTimeout(aiTimer);aiTimer=null;if(animationHandle)animationHandle.cancel();animationHandle=null;animationPath=[];thinking=false;analysis=null;}
function calc(s,isTeacher,cb){if(worker)worker.terminate();const id=++serial;worker=new Worker('./worker.mjs?v='+VERSION,{type:'module'});worker.onmessage=({data:r})=>{if(r.id!==serial)return;worker.terminate();worker=null;if(r.error){thinking=false;cancelTutor();say('Não foi possível calcular, tente Analisar novamente');render();return}cb(r)};worker.onerror=()=>{if(id!==serial)return;thinking=false;cancelTutor();say('O motor não respondeu, tente novamente');render()};worker.postMessage({id,state:s,level,teacher:isTeacher})}
const matches=(m,p)=>p.every((x,i)=>m.path[i]===x);
const same=(a,b)=>a&&b&&a.path.join()===b.path.join()&&a.caps.join()===b.caps.join();
function currentMoves(){return legal(state.board,state.side)}
function isHuman(){return !reviewing&&(lesson!==null||mode==='local'||state.side===W)}
function render(){
 const ms=currentMoves(),end=outcome(state,ms),choices=selected.length?ms.filter(m=>matches(m,selected)):[],targets=new Set(choices.map(m=>m.path[selected.length]).filter(x=>x!==undefined)),board=$('board'),preview=state.board.slice();
 const visualPath=animationPath.length?animationPath:selected;
 if(visualPath.length>1){preview[visualPath[0]]=0;preview[visualPath.at(-1)]=state.board[visualPath[0]]}
 for(const id of ['ranks','ranksRight'])$(id).replaceChildren(...Array.from({length:8},(_,i)=>{const e=document.createElement('span');e.textContent=flip?i+1:8-i;return e}));
 for(const id of ['files','filesTop'])$(id).replaceChildren(...Array.from({length:8},(_,i)=>{const e=document.createElement('span');e.textContent='abcdefgh'[flip?7-i:i];return e}));
 board.replaceChildren();
 for(let j=0;j<64;j++){let i=flip?63-j:j,p=preview[i],dark=(Math.floor(i/8)+i%8)%2,btn=document.createElement('button');btn.className='sq '+(dark?'dark':'light')+(selected.at(-1)===i?' selected':'')+(targets.has(i)?' target':'')+(last.includes(i)?' last':'')+(animationPath.length>1&&animationPath.at(-1)===i?' moving':'');btn.type='button';btn.dataset.square=i;btn.setAttribute('aria-label',square(i)+(p?(p>0?' branca':' vermelha')+(Math.abs(p)===2?' dama':' pedra'):''));btn.disabled=!dark;btn.onclick=()=>click(i);if(p){const piece=document.createElement('span');piece.className='piece '+(p>0?'white':'red')+(Math.abs(p)===2?' king':'');btn.append(piece)}board.append(btn)}
 $('blackCount').textContent=state.board.filter(p=>p<0).length+' peças';$('whiteCount').textContent=state.board.filter(p=>p>0).length+' peças';
 $('opponent').textContent=lesson!==null?'Adversário do exercício':mode==='ai'?'Computador • Nível '+level:'Vermelhas';$('you').textContent=mode==='ai'?'Você':'Brancas';
 renderDraw(state,end,$)
 $('status').textContent=end?(end.winner===0?'Empate: '+end.reason:(end.winner===W?'Brancas':'Vermelhas')+' venceram'):reviewing?'Revisão da partida':animationPath.length?'Computador jogando…':thinking?'Calculando…':(mode==='ai'&&state.side===W?'Sua vez':(state.side===W?'Brancas':'Vermelhas')+' a jogar')+(ms[0]?.caps.length?' • Captura obrigatória: '+ms[0].caps.length:'');
 $('moves').textContent=trail.map((t,i)=>((i%2===0?Math.floor(i/2)+1+'. ':'')+notation(t.move)+(t.grade?' ['+t.grade+']':''))).join('   ')||'Nenhum lance';
 if(finished||end){deepMode=false;updateMode()}
 $('flip').disabled=animationPath.length>0;$('undo').disabled=!trail.length||reviewing;$('hint').disabled=!analysis||!!end||finished||thinking||!isHuman();$('analyze').disabled=!!end||finished||(!deepMode&&(thinking||!isHuman()));
}
function grade(m,r){const best=r.ranked[0],actual=r.ranked.find(x=>same(x.move,m));if(!actual)return {label:'Legal',loss:0};const loss=Math.max(0,best.score-actual.score);return {label:loss<=5?'Melhor':loss<=25?'Boa':loss<=65?'Imprecisão':loss<=140?'Ruim':'Muito ruim',loss}}
function commit(m,g=null){cancelTutor(lesson!==null);const before=state;state=advance(state,m);trail.push({before,move:m,grade:g?.label||null});last=[...new Set(m.path)];selected=[];analysis=null;const end=outcome(state);if(lesson!==null){lessonMoves++;const target=lessons[lesson].target;const solved=target?m.path.map(square).join('')===target:(!g||g.loss<=25);if(solved){if(!data.done.includes(lesson))data.done.push(lesson);save();say(target?'Exercício concluído! '+lessons[lesson].title+' • '+lessons[lesson].solution:'Exercício concluído! '+(g?.label||'Jogada legal')+'. Volte a Aprender para seguir.');finished=true}else{say('Tente novamente: compare a resposta do adversário.');state=before;trail.pop();last=[];lessonMoves--}render();if(!finished)coach();return}
 if(end&&!finished){cancelTutor();finished=true;data.games.unshift({date:new Date().toISOString(),winner:end.winner,reason:end.reason,mode,level,moves:trail.map(t=>({move:t.move,grade:t.grade}))});save()}
 persist();render();if(!end&&mode==='ai'&&state.side!==W)startComputer();else if(!end)coach()
}
const speeds={fast:{delay:450,step:180},normal:{delay:1500,step:300},slow:{delay:2800,step:500}};
function startComputer(){
 holdAdvice('Aguardando o adversário…')

 thinking=true;render();const started=Date.now(),timing=speeds[speed]||speeds.normal;
 calc(state,false,r=>{
  const id=serial;
  if(!r.chosen){thinking=false;cancelTutor();render();return}
  aiTimer=setTimeout(()=>{aiTimer=null;if(id===serial)animateComputer(r.chosen,id,timing.step)},Math.max(0,timing.delay-(Date.now()-started)));
 });
}
function animateComputer(move,id,step){
 const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 animationPath=[move.path[0]];last=[...new Set(move.path)];selected=[];render();
 let index=1;
 function next(){
  if(id!==serial)return;
  if(index>=move.path.length){animationPath=[];animationHandle=null;thinking=false;commit(move);return}
  const from=move.path[index-1],to=move.path[index];animationPath=move.path.slice(0,index+1);render();
  const source=$('board').querySelector('[data-square="'+from+'"]'),target=$('board').querySelector('[data-square="'+to+'"]'),piece=target?.querySelector('.piece');
  const a=source?.getBoundingClientRect(),b=target?.getBoundingClientRect();
  if(!reduced&&piece?.animate&&a&&b&&a.width&&b.width){
   animationHandle=piece.animate([{transform:'translate('+(a.left-b.left)+'px,'+(a.top-b.top)+'px)',zIndex:5},{transform:'translate(0,0)',zIndex:5}],{duration:step,easing:'ease-in-out'});
  }
  index++;
  aiTimer=setTimeout(()=>{aiTimer=null;if(id!==serial)return;animationHandle=null;next()},reduced?80:step);
 }
 next();
}
let tutor=null, deepMode=false
function updateMode(){
 $('analyze').textContent=deepMode?'Desativar análise':'Analisar'
 $('analyze').setAttribute('aria-pressed',String(deepMode))
}
// Keep the previous turn visible, but never use it to grade or select a move.
function holdAdvice(message){
 $('wait').textContent=message
 $('teacher').dataset.pending=String(!!message)
 $('hint').disabled=!!message
 for(const button of $('choices').children)button.disabled=!!message
}
function cancelTutor(clear=true){
 tutor?.terminate()
 tutor=null
 updateMode()
 if(clear){
  holdAdvice('')
  analysis=null
  for(const id of ['hint','alternatives','why','metrics'])$(id).hidden=true
  for(const id of ['choices','plan','alerts','line','analysisLabel'])$(id).replaceChildren()
  $('eval').hidden=true
 }
}
function previewMove(move){
 if(!analysis||selected.length>1||thinking||finished||!isHuman())return
 selected=[move.path[0]]
 render()
}
function drawAdvice(r){
 if(!analysis)$('teacher').scrollTop=0
 holdAdvice('')
 analysis=r
 const best=r.ranked[0], info=advice(state,r)
 const title=m=>m.path.map(square).join(' → ')
 $('hint').hidden=false
 $('hint').textContent=title(best.move)
 $('why').hidden=false
 $('metrics').hidden=false
 $('alternatives').hidden=r.ranked.length<2
 $('choices').replaceChildren(...r.ranked.slice(1,3).map(x=>{
  const item=document.createElement('button')
  item.textContent=title(x.move)
  item.onclick=()=>{previewMove(x.move)}
  return item
 }))
 if(lesson===null&&$('feedback').textContent==='Selecione uma peça para começar')say('')
 $('plan').textContent=info.plan
 $('alerts').replaceChildren()
 for(const [label,items,cls] of [['Oportunidade',info.opportunities,'gain'],['Atenção',info.risks,'risk']]){
  if(!items.length)continue
  const el=document.createElement('div')
  el.className=cls
  el.textContent=label+' • '+items[0]
  $('alerts').append(el)
  if(items.length>1){
   const more=document.createElement('details'),summary=document.createElement('summary')
   summary.textContent='Outros exemplos ('+(items.length-1)+')'
   more.append(summary)
   for(const t of items.slice(1)){const p=document.createElement('p');p.textContent=t;more.append(p)}
   $('alerts').append(more)
  }
 }
 const v=best.score
 const score=Math.abs(v)>90000?(v>0?'Vitória calculada':'Derrota calculada'):best.reason&&v===0?'Linha de empate':Math.abs(v)<25?'Equilíbrio estimado':v>0?'Vantagem estimada':'Desvantagem estimada'
 $('eval').hidden=false
 $('evalfill').style.width=(50+Math.max(-48,Math.min(48,v/9)))+'%'
 $('line').textContent=score+' • '+(state.side===W?'Brancas':'Vermelhas')+'\nLinha prevista • '+best.line.map(notation).join('  →  ')
}
function coach(deep=deepMode){
 if(!isHuman()||finished||thinking||tab!=='game'||outcome(state))return
 cancelTutor(false)
 if(!analysis)holdAdvice('Atualizando dicas…')
 $('analysisLabel').textContent=deep?'Analisando por até 15 s…':'Calculando dicas…'
 const job=tutor=new Worker('./study.mjs?v='+VERSION,{type:'module'})
 const fail=()=>{if(job===tutor){deepMode=false;cancelTutor(!analysis);$('analysisLabel').textContent='Análise interrompida, tente novamente'}}
 job.onerror=fail
 job.onmessage=({data:r})=>{
  if(job!==tutor)return
  if(r.error)return fail()
  if(r.ranked&&(!analysis||r.depth>=analysis.depth))drawAdvice(r)
  const depth=analysis?.depth||0
  $('analysisLabel').textContent=(deep?(r.done?'Análise concluída':'Analisando até 15 s'):'Dicas')+' • '+depth+' lances • '+r.nodes.toLocaleString('pt-BR')+' posições'+(r.done?'':r.progress?' • buscando '+r.depth+' lances':' • calculando…')
  if(r.done)cancelTutor(false)
 }
 job.postMessage({state,deep})
}
function submit(m){
 if(lesson!==null&&!analysis){
  cancelTutor()
  thinking=true;render()
  calc(state,true,r=>{thinking=false;commit(m,grade(m,r))})
  return
 }
 const g=analysis?grade(m,analysis):null
 if(lesson===null)say('Último lance • '+notation(m)+(g?' ('+g.label+')'+(g.loss>25?' • Melhor opção calculada '+notation(analysis.ranked[0].move):''):''))
 commit(m,g)
}
function click(i){if(thinking||finished||!isHuman()||outcome(state))return;const ms=currentMoves();if(selected.length){const next=[...selected,i],options=ms.filter(m=>matches(m,next));if(options.length){selected=next;const full=options.find(m=>m.path.length===next.length);if(full)submit(full);else render();return}if(selected.length>1)return}
 selected=ms.some(m=>m.path[0]===i)?[i]:[];if(!selected.length&&state.board[i]*state.side>0)say(ms[0]?.caps.length?'Essa peça não pode cumprir a lei da maioria. Escolha uma peça que capture '+ms[0].caps.length+'.':'Essa peça não tem movimento disponível.');render()}
function reset(board=initial()){deepMode=false;stop();state=newState(board);trail=[];selected=[];last=[];lessonMoves=0;finished=false;reviewing=false;$('eval').hidden=true;$('analysisLabel').textContent='';say(lesson===null?'Selecione uma peça para começar':lessons[lesson].task);persist();render();coach()}
function openLesson(i){lesson=i;tabTo('game');reset(lessons[i].board);say(lessons[i].text+' '+lessons[i].task)}
function menu(open){
 $('navigation').classList.toggle('expanded',open)
 $('menu').setAttribute('aria-expanded',String(open))
}
$('menu').onclick=()=>menu($('menu').getAttribute('aria-expanded')!=='true')
const wide=matchMedia('(min-width: 761px)')
$('alternatives').open=wide.matches
wide.addEventListener?.('change',e=>{$('alternatives').open=e.matches;menu(false)})
function tabTo(t){menu(false);tab=t;if(t!=='game'&&!thinking)cancelTutor();else if(!tutor&&!analysis)coach();document.querySelectorAll('.view').forEach(el=>el.hidden=el.id!==t);document.querySelectorAll('[data-tab]').forEach(el=>el.classList.toggle('active',el.dataset.tab===t));if(t==='learn')renderLessons();if(t==='history')renderHistory()}
function renderLessons(){$('lessons').replaceChildren(...lessons.map((l,i)=>{const card=document.createElement('div');card.className='panel';const h=document.createElement('h2');h.textContent=l.title+(data.done.includes(i)?' ✓':'');const p=document.createElement('p');p.textContent=l.text;const b=document.createElement('button');b.textContent=data.done.includes(i)?'Praticar novamente':'Praticar';b.onclick=()=>openLesson(i);card.append(h,p,b);return card}))}
function renderHistory(){const games=data.games.filter(g=>g.mode==='ai'),grades=games.flatMap(g=>g.moves.filter(m=>m.grade).map(m=>m.grade));$('stats').replaceChildren(...[['Partidas contra máquina',games.length],['Vitórias',games.filter(g=>g.winner===W).length],['Empates',games.filter(g=>g.winner===0).length],['Exercícios',data.done.length+' / '+lessons.length],['Jogadas boas ou melhores',grades.length?Math.round(100*grades.filter(g=>g==='Boa'||g==='Melhor').length/grades.length)+'%':'Sem dados']].map(([label,v])=>{const p=document.createElement('div');p.className='panel';const s=document.createElement('div');s.className='stat';s.textContent=v;p.append(s,label);return p}));$('games').replaceChildren(...data.games.slice(0,50).map(g=>{const p=document.createElement('div');p.className='panel';const text=document.createElement('p');text.textContent=new Date(g.date).toLocaleString('pt-BR')+' • '+(g.winner===0?'Empate':g.winner===W?'Brancas venceram':'Vermelhas venceram')+' • '+g.reason;const btn=document.createElement('button');btn.textContent='Rever lances';btn.onclick=()=>{stop();lesson=null;reviewing=true;finished=true;state=newState();trail=[];for(const t of g.moves){trail.push({before:state,...t});state=advance(state,t.move)}last=g.moves.at(-1)?.move.path||[];selected=[];tabTo('game');say('Revisão: '+trail.map(t=>notation(t.move)+(t.grade?' ('+t.grade+')':'')).join(' · '));render()};p.append(text,btn);return p}))}
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>tabTo(b.dataset.tab));
$('new').onclick=()=>{lesson=null;reset()};$('flip').onclick=()=>{flip=!flip;render()};$('hint').onclick=()=>{if(analysis){previewMove(analysis.ranked[0].move)}else if(!tutor)coach()};
$('analyze').onclick=()=>{
 deepMode=!deepMode
 cancelTutor(false)
 if(deepMode||!analysis)coach()
 else $('analysisLabel').textContent='Dicas • última avaliação mantida • '+analysis.depth+' lances'
};
$('speed').onchange=()=>{speed=$('speed').value;prefs()};$('level').onchange=()=>{level=+$('level').value;prefs();$('opponent').textContent=lesson!==null?'Adversário do exercício':mode==='ai'?'Computador • Nível '+level:'Vermelhas'};$('mode').onchange=()=>{mode=$('mode').value;prefs();lesson=null;reset()};
$('undo').onclick=()=>{if(!trail.length)return;stop();let t=trail.pop();if(mode==='ai'&&lesson===null&&t.before.side!==W&&trail.length)t=trail.pop();state=t.before;finished=false;selected=[];last=[];say('Lance desfeito.');persist();render();coach()};
$('export').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.download='damas-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
let remote=null,reloading=false;const newer=(a,b)=>{const x=a.split('.').map(Number),y=b.split('.').map(Number);for(let i=0;i<3;i++)if(x[i]!==y[i])return x[i]>y[i];return false};
async function checkUpdates(auto=false){$('updateState').textContent='Verificando…';try{const r=await fetch('./version.json?check='+Date.now(),{cache:'no-store'});if(!r.ok)throw Error();const j=await r.json();if(!/^\d+\.\d+\.\d+$/.test(j.version))throw Error();remote=j.version;const available=newer(remote,VERSION);$('updateBtn').disabled=!available;$('updateState').textContent=available?'Nova versão disponível':'Atualizado';if(available&&auto&&new URL(location.href).searchParams.get('v')!==remote)updateApp()}catch{$('updateState').textContent='Não foi possível verificar';$('updateBtn').disabled=true}}
async function updateApp(){if(reloading||!remote||!newer(remote,VERSION))return;reloading=true;persist();try{const reg=await navigator.serviceWorker?.getRegistration();await reg?.update()}catch{}const u=new URL('./',location.href);u.searchParams.set('v',remote);u.searchParams.set('t',Date.now());location.replace(u)}
$('versionText').textContent='Versão '+VERSION;$('checkUpdatesBtn').onclick=()=>checkUpdates(false);$('updateBtn').onclick=updateApp;
if(data.current?.state?.board?.length===64){({state,trail,last,finished}=data.current);mode=data.current.mode||mode;$('mode').value=mode}
render();if(mode==='ai'&&state.side!==W&&!finished&&!outcome(state))startComputer();else coach();
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>{});checkUpdates(true);
