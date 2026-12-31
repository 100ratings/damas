import test from 'node:test'
import assert from 'node:assert/strict'
import {position,newState,legal,advance,notation,outcome,key} from './engine.mjs'
import {drawInfo,renderDraw} from './draw.mjs'
const start=p=>newState(position(p))
const move=(s,n)=>{
 const m=legal(s.board,s.side).find(m=>notation(m)===n)
 assert.ok(m,n)
 return advance(s,m)
}
const restore=s=>JSON.parse(JSON.stringify(s))
test('invisível no início e na vitória',()=>{
 assert.equal(drawInfo(newState()),null)
 assert.equal(drawInfo(start({c3:-2})),null)
})
test('diagonal, meio turno, retomada, desfazer e saída da diagonal',()=>{
 const a=start({b2:2,d2:2,h2:2,h8:-2})
 assert.equal(drawInfo(a).remaining,5)
 assert.match(drawInfo(a).name,/3 damas contra 1 dama na diagonal principal/)
 const b=move(a,'b2–a3')
 assert.match(drawInfo(b).status,/Brancas • 4.*Vermelhas • 5/)
 const c=move(b,'h8–g7')
 assert.equal(drawInfo(restore(c)).remaining,4)
 assert.equal(drawInfo(restore(b)).remaining,5)
 const d=move(c,'a3–b4')
 assert.equal(drawInfo(move(d,'g7–h6')).limit,20)
})
test('final de 2 damas contra 1 termina após 5 turnos completos',()=>{
 let s=start({a1:2,c1:2,b8:-2})
 function path(s,n){
  if(!n)return outcome(s)?.reason==='Limite de lances do final'?[s]:null
  if(outcome(s))return null
  for(const m of legal(s.board,s.side)){
   if(m.caps.length)continue
   const tail=path(advance(s,m),n-1)
   if(tail)return [s,...tail]
  }
 }
 const seq=path(s,10)
 assert.deepEqual(seq.map(x=>drawInfo(x).remaining),[5,5,4,4,3,3,2,2,1,1,0])
 const nodes={},get=id=>nodes[id]??={style:{},dataset:{}}
 for(const [i,tone] of [[0,'green'],[6,'orange'],[8,'red'],[10,'done']]){
  renderDraw(seq[i],outcome(seq[i]),get)
  assert.equal(nodes.drawBox.dataset.tone,tone)
  assert.equal(nodes.drawCount.textContent,(5-i/2)+'/5')
 }
 renderDraw(newState(),null,get);assert(nodes.drawBox.hidden)
})
test('uma dama contra uma, duas por lado e prioridade de vitória',()=>{
 const s=start({a1:2,g7:-2})
 assert.equal(drawInfo(s).limit,2)
 s.endCount=3
 assert.equal(drawInfo(move(s,'a1×h8')),null)
})
test('20 lances por lado e reinício ao mover pedra',()=>{
 const s=start({a1:2,c3:1,e3:1,h6:-1})
 s.quiet=39
 assert.equal(drawInfo(s).remaining,1)
 assert.equal(drawInfo(move(s,'a1–b2')).remaining,0)
 assert.equal(drawInfo(move(s,'c3–b4')),null)
})
test('repetição, com mesma vez, conta ocorrências',()=>{
 const s=newState()
 s.seen[key(s.board,-s.side)]=2
 assert.equal(drawInfo(s),null)
 s.seen[key(s.board,s.side)]=2
 assert.equal(drawInfo(s).seen,2)
 s.seen[key(s.board,s.side)]=3
 assert.equal(drawInfo(s).remaining,0)
 assert.equal(outcome(s).winner,0)
})
