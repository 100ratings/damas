import {legal,advance,outcome,evaluate,notation,square,play,at} from './engine.mjs?v=1.0.9';

// Full windows at the root keep alternative scores comparable.
// Only complete iterations replace the displayed advice.
export function study(state,deep,send,clock=Date.now){
 const budget=deep?15000:900, start=clock(), stop={}, order=new Map()
 let nodes=0, tick=start, result, depth=0
 const roots=legal(state.board,state.side)
 if(outcome(state,roots))return
 function visit(s,d,alpha,beta,ply){
  nodes++
  if(!(nodes%128)){
   const now=clock()
   if(result&&now-start>=budget)throw stop
   if(deep&&now-tick>=400){tick=now;send({progress:true,nodes,depth})}
  }
  const moves=legal(s.board,s.side),end=outcome(s,moves)
  if(end)return {score:end.winner?ply-100000:0,line:[],reason:end.reason,solved:true}
  if(d<=0&&!moves[0].caps.length)return {score:evaluate(s.board,s.side),line:[],solved:false}
  const key=s.board.join('')+'/'+s.side, first=order.get(key)
  if(first){const i=moves.findIndex(m=>m.path.join()===first);if(i>0)moves.unshift(...moves.splice(i,1))}
  let best,solved=true
  for(const m of moves){
   const v=visit(advance(s,m),d-1,-beta,-alpha,ply+1)
   solved=solved&&v.solved
   if(!best||-v.score>best.score)best={score:-v.score,line:[m,...v.line],reason:v.reason}
   alpha=Math.max(alpha,best.score)
   if(alpha>=beta)break
  }
  if(order.size>60000)order.clear()
  order.set(key,best.line[0].path.join())
  return {...best,solved}
 }
 try{
  for(depth=1;;depth++){
   const ranked=(result?.ranked.map(x=>x.move)||roots).map(move=>{
    const v=visit(advance(state,move),depth-1,-Infinity,Infinity,1)
    return {move,score:-v.score,line:[move,...v.line],reason:v.reason,solved:v.solved}
   }).sort((a,b)=>b.score-a.score)
   const done=ranked.every(x=>x.solved)||ranked[0].score>90000||clock()-start>=budget||(!deep&&depth>=9)
   result={ranked,depth,nodes,done}
   send(result)
   if(done)return
  }
 }catch(e){if(e!==stop)throw e;send({...result,nodes,done:true})}
}
const name=m=>notation(m).replaceAll('–',' → ')
const count=m=>m.caps.length
const crowns=(s,m)=>Math.abs(s.board[m.path[0]])===1&&Math.abs(play(s.board,m)[m.path.at(-1)])===2
// Compare every landing, including intermediate jumps. Translation and
// half-turns preserve the geometry and the direction of an advancing man.
function shape(paths,side){
 const origin=paths[0][0]
 return paths.map(path=>path.map(i=>side*((i>>3)-(origin>>3))*16+side*((i&7)-(origin&7))).join(',')).join('/')
}
const patterns=[
 ['Napoleão','f4e5 f6d4 h4g5 h6f4 g3e5c3a1','Duas entregas atraem as pedras para uma tomada tripla'],
 ['Napoleão','e5d6 c7e5 a5b6 a7c5 b4d6f4d2','Duas entregas preparam a tomada tripla'],
 ['Requebrada','e3d4 g5e3c5 c1b2 a3c1e3 f2d4b6d8f6h8','Duas tomadas duplas do rival preparam uma captura de cinco pedras'],
 ['Requebrada','c3b4 a5c3e5 c1b2 a3c1e3 f2d4b6d8f6h8','As entregas abrem uma rota de cinco capturas'],
 ['Pulo do Gato','d2e3 f4d2 c3e1 a5c3 b2d4f6h8','A recaptura para trás abre caminho para a tomada tripla']
].map(([title,text,idea])=>({title,idea,key:shape(text.split(' ').map(m=>m.match(/../g).map(at)),1)}))
export function namedTactic(s,line){
 if(line.length<5)return ''
 const moves=line.slice(0,5)
 const key=shape(moves.map(m=>m.path),s.side)
 const hit=patterns.find(p=>p.key===key)
 if(!hit)return ''
 let board=s.board
 for(const m of moves){
  if(Math.abs(board[m.path[0]])!==1)return ''
  board=play(board,m)
 }
 return 'Golpe '+hit.title+' • '+hit.idea+'. Sequência possível: '+moves.map(notation).join(' / ')
}
function tactic(s,line){
 const [a,b,c]=line
 if(!a)return ''
 if(b&&c&&!count(a)&&b.caps.includes(a.path.at(-1))&&count(c)>count(b)){
  const x=count(c),y=count(b)
  const label=(x===2&&y===1||x===3&&y===2)?'Combinação direta '+x+'×'+y:'Sacrifício para ganhar material'
  const forced=legal(play(s.board,a),-s.side).length===1
  return label+' com '+name(a)+'. '+(forced?'A única resposta é ':'Se a resposta for ')+name(b)+', '+name(c)+' captura '+x+' peças após a entrega de '+y
 }
 if(count(a)>1)return 'Captura '+(count(a)===2?'dupla':count(a)===3?'tripla':'em cadeia')+' com '+name(a)+' pela lei da maioria'
 if(crowns(s,a))return 'Coroação com '+name(a)
 return ''
}
export function advice(s,r){
 const best=r.ranked[0], [m,b,c]=best.line, dest=square(m.path.at(-1)),reply=advance(s,m)
 const opportunities=[],risks=[]
 for(const v of r.ranked){
  const own=namedTactic(s,v.line)||tactic(s,v.line)
  if(own)opportunities.push((v===best?'':'Alternativa '+name(v.move)+' • ')+own)
  const next=advance(s,v.move)
  const threat=namedTactic(next,v.line.slice(1))||tactic(next,v.line.slice(1))
  if(threat)risks.push('Após '+name(v.move)+', o adversário tem esta possibilidade. '+threat)
  else if(v.line[1]?.caps.length&&!v.line[2]?.caps.length&&v.score<best.score-25)risks.push('Após '+name(v.move)+', o adversário pode tomar com '+name(v.line[1])+' sem recaptura imediata')
 }
 let plan=''
 if(!b&&best.reason)plan=best.reason
 else if(count(m))plan='Tome '+count(m)+' peça(s) neste lance. A captura máxima é obrigatória'
 else if(crowns(s,m))plan='Chegue a '+dest+' para transformar a pedra em dama'
 else if(['d4','e5'].includes(dest))plan='Ocupe '+dest+' para controlar o centro'
 else if(b&&count(b))plan='Calcule a troca antes de avançar. O adversário terá de capturar'
 else {
  const i=m.path.at(-1),p=reply.board[i],support=[-1,1].filter(k=>(i%8+k)>=0&&i%8+k<8&&reply.board[i+8*s.side+k]*s.side>0)
  plan=support.length?'Em '+dest+', a peça fica apoiada por '+support.map(k=>square(i+8*s.side+k)).join(' e '):Math.abs(p)===2?'Reposicione a dama em '+dest:'Avance até '+dest
  if(b&&!count(b))plan+='. Não há captura imediata do adversário'
 }
 if(b)plan+='. '+(legal(reply.board,reply.side).length===1?'A única resposta é ':'Uma resposta possível é ')+name(b)
 if(c)plan+='. Então jogue '+name(c)+(crowns(advance(reply,b),c)?' para coroar':count(c)?' para tomar '+count(c)+' peça(s)':' para chegar a '+square(c.path.at(-1)))
 // Look beyond the immediate exchange in the principal variation.
 let cursor=s
 for(let i=0;i<Math.min(best.line.length,10);i++){
  const move=best.line[i]
  if(i>=2){
   const motif=namedTactic(cursor,best.line.slice(i))||tactic(cursor,best.line.slice(i))
   if(motif){
    const who=i%2?'o adversário':'você'
    const note='Se a sequência prevista se confirmar, '+who+' pode aproveitar o lance '+(i+1)+' • '+motif
    ;(i%2?risks:opportunities).push(note)
   }
  }
  cursor=advance(cursor,move)
 }
 if(c&&!count(c)&&!crowns(advance(reply,b),c)){
  const after=play(reply.board,b),target=c.path.at(-1)
  const threats=legal(after,s.side * -1).filter(x=>x.caps.includes(c.path[0]))
  const goal=threats.length?'retirar a peça da linha de captura':Math.abs(after[c.path[0]])===1&&(target>>3)===(s.side===1?1:6)?'aproximar a pedra da coroação':['d4','e5'].includes(square(target))?'ocupar o centro':''
  plan=plan.replace(' para chegar a '+square(target),goal?' para '+goal:'')
 }
 for(const items of [opportunities,risks])items.sort((a,b)=>Number(b.includes('Golpe '))-Number(a.includes('Golpe ')))
 return {plan,opportunities:[...new Set(opportunities)],risks:[...new Set(risks)]}
}
