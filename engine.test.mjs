import test from 'node:test';import assert from 'node:assert/strict';
import {initial,position,legal,play,newState,advance,outcome,notation,at,search,key,endClass} from './engine.mjs';
import {lessons} from './lessons.mjs';
const paths=(b,s=1)=>legal(b,s).map(notation);
test('início: 12 peças por lado e sete lances brancos',()=>{const b=initial();assert.equal(b.filter(p=>p===1).length,12);assert.equal(b.filter(p=>p===-1).length,12);assert.equal(legal(b,1).length,7)});
test('pedras não andam para trás sem captura',()=>{assert.deepEqual(paths(position({d4:1,h8:-1})),['d4–c5','d4–e5'])});
test('captura para trás obrigatória',()=>{assert.deepEqual(paths(position({d4:1,c3:-1,h8:-1})),['d4×b2'])});
test('maioria global exclui peça com captura menor',()=>{assert.deepEqual(paths(position({b2:1,c3:-1,e5:-1,g3:1,f4:-1,h8:-1})),['b2×d4×f6'])});
test('captura múltipla remove vítimas ao final',()=>{const b=position({b2:1,c3:-1,e5:-1,h8:-1}),m=legal(b,1)[0],n=play(b,m);assert.equal(m.caps.length,2);assert.equal(n[at('f6')],1);assert.equal(n[at('c3')],0);assert.equal(n[at('e5')],0);assert.equal(b[at('c3')],-1)});
test('dama voadora escolhe aterrissagem',()=>{assert.deepEqual(paths(position({a1:2,d4:-1})),['a1×e5','a1×f6','a1×g7','a1×h8'])});
test('vítima capturada bloqueia retorno da dama',()=>{const b=position({d4:2,c3:-1,e5:-1});assert(legal(b,1).every(m=>m.caps.length===1))});
test('pedra promove apenas ao concluir',()=>{const b=position({c7:1,h6:-1});assert.equal(play(b,legal(b,1)[0])[at('b8')],2);const q=position({b6:1,c7:-1,e7:-1});const m=legal(q,1)[0];assert.equal(notation(m),'b6×d8×f6');assert.equal(play(q,m)[at('f6')],1)});
test('empate por repetição tripla com lado igual',()=>{let s=newState(position({a1:2,h2:2,b8:-2,g7:-2,c3:1}));s.seen[key(s.board,s.side)]=3;assert.equal(outcome(s).winner,0)});
test('vinte lances por lado de dama',()=>{let s=newState(position({a1:2,c3:2,e3:2,b8:-2,d8:-2,f8:-2}));s.quiet=40;assert.equal(outcome(s).winner,0)});
test('final uma dama contra uma dama: 2 lances por lado',()=>{let s=newState(position({a1:2,g7:-2}));s.endCount=4;assert.equal(outcome(s).winner,0)});
test('sem jogada é derrota',()=>{let s=newState(position({a7:-1}));assert.equal(outcome(s).winner,-1)});
test('todas as lições possuem lances legais',()=>{for(const l of lessons)assert(legal(l.board,1).length,l.title)});
test('motor só escolhe lance legal em todos oito níveis',()=>{const s=newState(position({d4:1,c3:-1,h8:-1}));for(let i=1;i<=8;i++){let r=search(s,i);assert.equal(notation(r.chosen),'d4×b2')}});
test('partida aleatória mantém invariantes',()=>{for(let g=0;g<15;g++){let s=newState();for(let i=0;i<150;i++){let m=legal(s.board,s.side);if(outcome(s,m))break;let chosen=m[Math.floor(Math.random()*m.length)];let n=advance(s,chosen);assert.equal(n.side,-s.side);assert.equal(s.board.filter(Boolean).length-n.board.filter(Boolean).length,chosen.caps.length);assert(n.board.every((p,i)=>!p||((i>>3)+(i&7))%2===1));s=n}}});

import {chooseReply} from './engine.mjs'
test('varia aberturas e evita respostas recentes sem sair do grupo permitido',()=>{
 const ranked=[0,0,-3,-12,-110].map((score,i)=>({score,move:{path:[i,i+9]}}))
 const choose=(level,recent=[],r=.999)=>chooseReply(ranked,level,recent,()=>r)
 assert.equal(choose(1),ranked[4])
 assert.equal(choose(5),ranked[3])
 assert.equal(choose(7),ranked[2])
 assert.equal(choose(8),ranked[1])
 assert.equal(choose(8,[],0),ranked[0])
 assert.equal(choose(8,['1,10']),ranked[0])
 assert.equal(choose(8,['0,9','1,10']),ranked[1])
})
test('mantém vitórias forçadas e não inventa outra opção numa captura única',()=>{
 const win={score:99997,move:{path:[1,2]}},later={score:99993,move:{path:[1,3]}}
 for(let level=1;level<=8;level++){
  assert.equal(chooseReply([win,later],level,['1,2']),win)
  assert.equal(chooseReply([later],level,['1,3']),later)
 }
})
