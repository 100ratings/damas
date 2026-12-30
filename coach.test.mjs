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
