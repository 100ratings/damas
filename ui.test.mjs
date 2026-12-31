import test from 'node:test';
import assert from 'node:assert/strict';
import {newState,position,initial,legal,at} from './engine.mjs';

test('interface: coordenadas, espera, animação, velocidade e cancelamento',async()=>{
 const nodes=new Map(),animations=[];let clock=0,nextId=0;const timers=new Map();
 class El{
  constructor(){this.children=[];this.dataset={};this.style={};this.classList={toggle(){}};this.value='';this.textContent='';this.hidden=false;}
  replaceChildren(...children){this.children=children}
  append(...children){this.children.push(...children)}
  showModal(){this.open=true}
  close(){this.open=false}
  setAttribute(){}
  querySelector(s){if(s==='.piece')return this.children.find(e=>e.className?.includes('piece'));return this.children.find(e=>String(e.dataset.square)===s.split('"')[1])}
  getBoundingClientRect(){const i=Number(this.dataset.square)||0;return {left:i%8*40,top:(i>>3)*40,width:40}}
  animate(frames,opts){animations.push({frames,opts});return {cancel(){}}}
 }
 const node=id=>{if(!nodes.has(id))nodes.set(id,new El());return nodes.get(id)};
 const real={setTimeout:globalThis.setTimeout,clearTimeout:globalThis.clearTimeout,now:Date.now,fetch:globalThis.fetch};
 globalThis.document={getElementById:node,createElement:()=>new El(),querySelectorAll:()=>[]};
 globalThis.Option=class{constructor(text,value){this.textContent=text;this.value=value}};
 const start=newState(position({g7:-1,f6:1,d4:1,a1:1}),-1);
 let saved={games:[{level:7,moves:[{grade:'Erro'},{grade:'Erro grave'}]}],prefs:{mode:'ai',level:8,teacher:'off',starter:'human'},current:{state:start,trail:[],last:[],finished:false,mode:'ai'}};
 globalThis.localStorage={getItem:()=>JSON.stringify(saved),setItem:(k,v)=>saved=JSON.parse(v)};
 Object.defineProperty(globalThis,'navigator',{value:{},configurable:true});
 globalThis.fetch=async()=>({ok:true,json:async()=>({version:'2.0.1'})});
 globalThis.matchMedia=()=>({matches:false});
 Date.now=()=>clock;
 globalThis.setTimeout=(fn,ms)=>{const id=++nextId;timers.set(id,{fn,at:clock+ms});return id};
 globalThis.clearTimeout=id=>timers.delete(id);
 const studies=[]
 globalThis.Worker=class{postMessage(d){
 if('deep' in d){
 this.deep=d.deep;studies.push(this)
 const ranked=legal(d.state.board,d.state.side).map(move=>({move,line:[move],score:0}))
 queueMicrotask(()=>this.onmessage({data:{ranked,depth:1,nodes:7,done:!d.deep}}))
 return
 }
 queueMicrotask(()=>this.onmessage({data:{id:d.id,chosen:legal(d.state.board,d.state.side)[0]}}))}terminate(){this.stopped=true}};
 function tick(ms){const target=clock+ms;while(true){const items=[...timers].filter(([,t])=>t.at<=target).sort((a,b)=>a[1].at-b[1].at);if(!items.length)break;const [id,t]=items[0];timers.delete(id);clock=t.at;t.fn()}clock=target}
 const labels=id=>node(id).children.map(e=>String(e.textContent)).join('');
 try{
  await import('./app.mjs');await Promise.resolve();
  assert.equal(node('level').children.length,5)
  assert.equal(+node('level').value,5)
  for(const id of ['ranks','ranksRight'])assert.equal(labels(id),'87654321');for(const id of ['files','filesTop'])assert.equal(labels(id),'abcdefgh');
  node('flip').onclick();for(const id of ['ranks','ranksRight'])assert.equal(labels(id),'12345678');for(const id of ['files','filesTop'])assert.equal(labels(id),'hgfedcba');
  node('flip').onclick();tick(1499);assert.equal(animations.length,0);
  tick(1);assert.equal(animations.length,1);assert.equal(animations[0].opts.duration,300);
  assert.equal(node('status').textContent,'Computador jogando…');
  tick(300);assert.equal(animations.length,2);
  tick(300);assert.equal(saved.current.state.side,1);assert.deepEqual(saved.games[0].moves.map(x=>x.grade),['Ruim','Muito ruim']);
  assert.equal(saved.current.state.board[at('c3')],-1)
  assert.equal(saved.levelScale,5)
  assert.equal(saved.games[0].originalLevel,7)
  assert.equal(saved.games[0].level,4)
  assert.deepEqual(saved.current.last,[at('g7'),at('e5'),at('c3')]);
  assert.equal(node('board').children.filter(e=>e.className.includes(' last')).length,3);
  node('speed').value='slow';node('speed').onchange();assert.equal(saved.prefs.speed,'slow');
  node('new').onclick();await Promise.resolve()
  assert.equal(node('choices').children.length,2)
  assert.equal(node('hint').textContent,'a3 → b4')
  assert(!nodes.has('arrows'))
  const selection=()=>node('board').children.find(e=>e.className.includes(' selected')).dataset.square
  node('choices').children[0].onclick();assert.equal(selection(),at('c3'))
  node('hint').onclick();assert.equal(selection(),at('a3'))
  node('analyze').onclick();await Promise.resolve()
  assert.equal(node('analyze').textContent,'Desativar análise')
  node('analyze').onclick();assert(studies.at(-1).stopped)
  node('analyze').onclick();await Promise.resolve()
  const complete=studies.at(-1)
  complete.onmessage({data:{done:true,nodes:100}})
  assert(complete.stopped)
  assert.equal(node('analyze').textContent,'Desativar análise')
  const playOpening=()=>{
   for(const sq of ['a3','b4'])node('board').querySelector('[data-square="'+at(sq)+'"]').onclick()
  }
  const prior=node('choices').children[0],plan=node('plan').textContent
  node('alternatives').open=true
  playOpening()
  assert.equal(node('wait').textContent,'Aguardando o adversário…')
  assert.equal(node('plan').textContent,plan)
  assert.equal(node('hint').textContent,'a3 → b4')
  assert(node('hint').disabled&&prior.disabled)
  assert.equal(node('hint').hidden,false)
  assert.equal(node('choices').children[0],prior)
  await Promise.resolve();tick(3300)
  assert.equal(node('wait').textContent,'Atualizando dicas…')
  assert.equal(node('choices').children[0],prior)
  assert(prior.disabled&&node('hint').disabled)
  await Promise.resolve()
  assert.equal(node('wait').textContent,'')
  assert.notEqual(node('choices').children[0],prior)
  assert(node('alternatives').open&&!node('hint').disabled)
  assert.notEqual(studies.at(-1),complete)
  assert(studies.at(-1).deep)
  node('undo').onclick();await Promise.resolve()
  assert(studies.at(-1).deep)
  const old=studies.at(-1)
  
  node('board').querySelector('[data-square="'+at('a3')+'"]').onclick();
  node('board').querySelector('[data-square="'+at('b4')+'"]').onclick();
  assert(old.stopped);old.onmessage({data:{error:true}});assert.equal(node("choices").children.length,2);assert(node("choices").children[0].disabled);await Promise.resolve();const count=animations.length;tick(2799);assert.equal(animations.length,count);
  node('undo').onclick();tick(6000);assert.equal(animations.length,count);assert.deepEqual(saved.current.state.board,initial());
  node('new').onclick();await Promise.resolve()
  assert(!studies.at(-1).deep)
  playOpening();await Promise.resolve();tick(3300)
  assert(node('hint').disabled&&!node('hint').hidden)
  await Promise.resolve()
  assert(!node('hint').disabled&&!node('hint').hidden)
  node('starter').value='alternate';node('starter').onchange()
  node('new').onclick();await Promise.resolve()
  assert.equal(saved.current.human,-1)
  assert.equal(labels('files'),'hgfedcba')
  assert.equal(node('bottomDisc').className,'disc red')
  assert.equal(node('you').textContent,'Você')
  tick(3300);await Promise.resolve()
  assert.equal(saved.current.state.side,-1)
  assert(node('undo').disabled)
  assert(!node('hint').disabled)
  const red=legal(saved.current.state.board,-1)[0]
  for(const sq of red.path)node('board').querySelector('[data-square="'+sq+'"]').onclick()
  await Promise.resolve();tick(3300);await Promise.resolve()
  node('undo').onclick();await Promise.resolve()
  assert.equal(saved.current.trail.length,1)
  assert.equal(saved.current.state.side,-1)
  node('new').onclick();await Promise.resolve()
  assert.equal(saved.current.human,1)
  assert.equal(labels('files'),'abcdefgh')
  const loadGame=async(name,state,human)=>{
   saved.current={state,human,trail:[],last:[],finished:false,mode:'ai'}
   saved.lastHuman=human
   await import('./app.mjs?'+name);await Promise.resolve()
  }
  await loadGame('win',newState(position({c5:-1,d4:1}),-1),-1)
  const playSquares=(...squares)=>{for(const sq of squares)node('board').querySelector('[data-square="'+at(sq)+'"]').onclick()}
  playSquares('c5','e3')
  assert(node('result').open)
  assert.equal(node('resultTitle').textContent,'Você ganhou!')
  assert.equal(saved.games[0].human,-1)
  assert.equal(saved.games[0].winner,-1)
  node('reviewGame').onclick()
  assert(!node('result').open)
  assert.equal(node('next').disabled,false)
  node('next').onclick()
  assert(node('next').disabled)
  assert.match(node('reviewLabel').textContent,/c5×e3/)
  node('previous').onclick()
  assert(node('previous').disabled)
  node('exitReview').onclick()
  assert(node('reviewTools').hidden)
  assert.equal(saved.current.state.board[at('e3')],-1)
  await loadGame('loss',newState(position({c3:1,d4:-1}),1),-1)
  tick(3300)
  assert.equal(node('resultTitle').textContent,'Você perdeu!')
  node('again').onclick();await Promise.resolve()
  assert.equal(saved.current.human,1)
  assert.deepEqual(saved.current.state.board,initial())
  const drawn=newState(position({a1:2,h6:-2}))
  drawn.endCount=3
  await loadGame('draw',drawn,1)
  playSquares('a1','b2')
  assert.equal(node('resultTitle').textContent,'Empate!')
  assert.match(node('resultReason').textContent,/Limite/)
  node('closeResult').onclick()
  assert(!node('result').open)
  node('starter').value='computer';node('starter').onchange()
  for(let i=0;i<2;i++){node('new').onclick();assert.equal(saved.current.human,-1)}
 }finally{globalThis.setTimeout=real.setTimeout;globalThis.clearTimeout=real.clearTimeout;Date.now=real.now;globalThis.fetch=real.fetch}
});
