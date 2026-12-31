import test from 'node:test'
import assert from 'node:assert/strict'
import {study,advice} from './coach.mjs'
import {newState,position,legal,advance,outcome,notation,key} from './engine.mjs'
function run(s){let last;study(s,false,r=>{if(r.ranked)last=r});return last}
test('direta 2×1 com resposta única e vitória',()=>{
 const s=newState(position({d2:1,c1:1,b4:-1,f4:-1})),r=run(s)
 assert.match(advice(s,r).opportunities[0],/direta 2×1/)
 assert.equal(outcome(r.ranked[0].line.reduce(advance,s)).winner,1)
})
test('ameaça de captura dupla do adversário',()=>{
 const s=newState(position({c3:1,b2:1,e5:-1,h8:-1})),r=run(s)
 assert(advice(s,r).risks.some(t=>t.includes('dupla')),JSON.stringify(advice(s,r)))
})
test('análise contínua produz linhas legais e pontua repetição como empate',()=>{
 const s=newState(),m=legal(s.board,1)[0],child=advance(s,m)
 s.seen[key(child.board,-1)]=2
 let depth=0
 assert.throws(()=>study(s,true,r=>{
  if(!r.ranked)return
  assert.equal(r.depth,++depth)
  assert.equal(r.ranked.find(x=>notation(x.move)===notation(m)).score+0,0)
  for(const v of r.ranked){
   let t=s
   for(const a of v.line){
    assert(!outcome(t))
    assert(legal(t.board,t.side).some(x=>notation(x)===notation(a)))
    t=advance(t,a)
   }
  }
  if(depth===5)throw Error('interromper')
 }),/interromper/)
})

import {lessons} from './lessons.mjs'
import {namedTactic} from './coach.mjs'
test('a análise termina aos 15 segundos mantendo a última iteração completa',()=>{
 let now=0,last,done
 study(newState(),true,r=>{
  if(r.done)done=r
  else if(r.ranked)last=r
 },()=>now+=500)
 assert(now>=15000&&now<=16000)
 assert.deepEqual(done.ranked,last.ranked)
})
for(const l of lessons.slice(12))test(l.title+' nas duas orientações',()=>{
 const s=newState(l.board),r=run(s),line=r.ranked[0].line
 const title=l.title.slice(4)
 assert(advice(s,r).opportunities[0].includes(title))
 assert.equal(line[0].path.map(i=>'abcdefgh'[i%8]+(8-(i>>3))).join(''),l.target)
 assert.equal(namedTactic(s,line.slice(0,4)),'')
 const t=newState(l.board.slice().reverse().map(x=>-x),-1)
 const invert=xs=>xs.map(i=>63-i)
 const reversed=line.map(m=>({path:invert(m.path),caps:invert(m.caps)}))
 assert(namedTactic(t,reversed).includes(title))
})
test('alerta quando o adversário pode aplicar o Pulo do Gato',()=>{
 const s=newState(position({b4:1,c3:1,b2:1,d2:1,a1:1,g7:-1,b6:-1,e5:-1,f4:-1}),-1)
 const move=legal(s.board,-1).find(m=>notation(m)==='b6–a5')
 const line=run(advance(s,move)).ranked[0].line
 assert.match(advice(s,{ranked:[{move,line:[move,...line],score:-99994}]}).risks[0],/Golpe Pulo do Gato/)
})
