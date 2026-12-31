export const W=1,B=-1,DIR=[[-1,-1],[-1,1],[1,-1],[1,1]];
const row=i=>i>>3,col=i=>i&7, inside=(r,c)=>r>=0&&r<8&&c>=0&&c<8;
export const square=i=>'abcdefgh'[col(i)]+(8-row(i));
export const at=s=> (8-Number(s[1]))*8+'abcdefgh'.indexOf(s[0]);
export const notation=m=>m.path.map(square).join(m.caps.length?'×':'–');
export function initial(){return Array.from({length:64},(_,i)=>(row(i)+col(i))%2?(row(i)<3?-1:row(i)>4?1:0):0)}
export function position(pieces){const b=Array(64).fill(0);for(const [s,p] of Object.entries(pieces))b[at(s)]=p;return b}
export function legal(b,side){
 const captures=[],quiet=[];
 for(let start=0;start<64;start++){const p=b[start];if(p*side<=0)continue;const king=Math.abs(p)===2,work=b.slice();work[start]=0;
  function dfs(i,path,caps){
   let extended=false;
   for(const [dr,dc] of DIR){let r=row(i)+dr,c=col(i)+dc;
    if(king)while(inside(r,c)&&work[r*8+c]===0){r+=dr;c+=dc}
    if(!inside(r,c))continue;const victim=r*8+c;
    if(work[victim]*side>=0||caps.includes(victim))continue;
    r+=dr;c+=dc;
    while(inside(r,c)&&work[r*8+c]===0){extended=true;dfs(r*8+c,[...path,r*8+c],[...caps,victim]);if(!king)break;r+=dr;c+=dc}
   }
   if(!extended&&caps.length)captures.push({path,caps});
  }
  dfs(start,[start],[]);
  for(const [dr,dc] of DIR){if(!king&&dr!==-side)continue;let r=row(start)+dr,c=col(start)+dc;
   while(inside(r,c)&&!b[r*8+c]){quiet.push({path:[start,r*8+c],caps:[]});if(!king)break;r+=dr;c+=dc}
  }
 }
 if(!captures.length)return quiet;const max=Math.max(...captures.map(m=>m.caps.length));return captures.filter(m=>m.caps.length===max)
}
export function play(b,m){const n=b.slice(),p=n[m.path[0]],end=m.path.at(-1);n[m.path[0]]=0;for(const c of m.caps)n[c]=0;n[end]=Math.abs(p)===1&&row(end)===(p>0?0:7)?p*2:p;return n}
export function key(b,s){let text='';for(let i=0;i<64;i++)text+='01234'[b[i]+2];return text+s}
export function endClass(b){
 const pieces=[1,-1].map(s=>({men:b.filter(p=>p===s).length,k:b.filter(p=>p===2*s).length,diag:b.some((p,i)=>p===2*s&&row(i)+col(i)===7)}));
 const [a,z]=pieces, total=x=>x.men+x.k;
 if(a.k===1&&z.k===1&&!a.men&&!z.men)return '2:1x1';
 if(a.k&&z.k&&total(a)<=2&&total(z)<=2)return '5:small';
 for(const [x,y] of [[a,z],[z,a]])if(total(x)===3&&x.k&&y.k===1&&!y.men&&y.diag)return '5:diagonal';
 return '';
}
export function newState(board=initial(),side=W){return {board,side,quiet:0,endCount:0,endType:endClass(board),seen:{[key(board,side)]:1}}}
export function advance(s,m){const board=play(s.board,m),side=-s.side,k=key(board,side),endType=endClass(board);return {board,side,quiet:!m.caps.length&&Math.abs(s.board[m.path[0]])===2?s.quiet+1:0,endType,endCount:endType?(endType===s.endType?s.endCount+1:0):0,seen:{...s.seen,[k]:(s.seen[k]||0)+1}}}
function drawReason(s,id){
 if(s.seen[id]>=3)return 'Repetição tripla'
 if(s.quiet>=40)return '20 lances de dama de cada jogador sem captura ou movimento de pedra'
 if(s.endType&&s.endCount>=2*Number(s.endType[0]))return 'Limite de lances do final'
 return ''
}
export function outcome(s,moves=legal(s.board,s.side)){
 if(!moves.length)return {winner:-s.side,reason:'Sem jogadas legais'}
 const reason=drawReason(s,key(s.board,s.side))
 return reason?{winner:0,reason}:null
}
// Scores in roughly hundredths of a man. Use the same evaluator for both workers.
export function evaluate(b,side){
 let total=0,material=0,score=0
 for(let i=0;i<64;i++)if(b[i]){
  total++
  material+=Math.sign(b[i])*(Math.abs(b[i])===2?3:1)
 }
 const ending=total<=6
 for(let i=0;i<64;i++){
  const p=b[i]
  if(!p)continue
  const s=Math.sign(p),r=row(i),c=col(i),king=Math.abs(p)===2
  const center=7-Math.abs(r-3.5)-Math.abs(c-3.5)
  const distance=s===W?r:7-r
  let mobility=0,support=0,danger=0,runway=0
  for(const [dr,dc] of DIR){
   let y=r+dr,x=c+dc
   if(!inside(y,x))continue
   const near=b[y*8+x]
   if(near*s>0&&dr===s)support++
   if(!near&&(king||dr===-s)){
    mobility++
    if(king){
     while(inside(y+=dr,x+=dc)&&!b[y*8+x])mobility++
    }else if(distance<=3){
     while(inside(y+=dr,x+=dc)&&!b[y*8+x]){}
     if(y<0||y>7)runway++
    }
   }
   // Men can jump backwards, flying kings can approach from farther away.
   if(inside(r-dr,c-dc)&&!b[(r-dr)*8+c-dc]){
    y=r+dr;x=c+dc
    while(inside(y,x)&&!b[y*8+x]){y+=dr;x+=dc}
    if(near*s<0||(inside(y,x)&&b[y*8+x]===-2*s))danger++
   }
  }
  let v=king?290+2*center+mobility*3+(r+c===7?12:0)
   :100+3*center+support*6+mobility*3+(distance===7&&!ending?9:0)
    +(7-distance)*(ending?4:1)+(runway?[0,34,15,6][distance]||0:0)
  if(!mobility)v-=ending?22:9
  if(danger)v-=king?24:8
  if(ending&&king&&material*s<0&&r+c===7)v+=18
  score+=s*v
 }
 return score*side
}
export const levels=[
 {name:'Iniciante',depth:1,ms:80,margin:125},
 {name:'Amador',depth:3,ms:300,margin:35},
 {name:'Intermediário',depth:6,ms:1000,margin:12},
 {name:'Experiente',depth:10,ms:3500,margin:3},
 {name:'Profissional',depth:Infinity,ms:15000,margin:0}
]
export const migrateLevel=n=>[1,1,2,3,3,4,4,5][Number(n)-1]??3
// A history of moves for this exact position only affects the opponent.
export function chooseReply(ranked,level,recent=[],random=Math.random){
 const best=ranked[0].score
 const margin=Math.abs(best)>90000?0:levels[level-1]?.margin??0
 const pool=ranked.filter(v=>best-v.score<=margin&&!(best===0&&ranked[0].solved&&(!v.solved||v.score<0)))
 const fresh=pool.filter(v=>!recent.includes(v.move.path.join()))
 const choices=fresh.length?fresh:pool.filter(v=>!recent.slice(0,Math.ceil((pool.length-1)/2)).includes(v.move.path.join()))
 const weights=choices.map(v=>Math.exp((v.score-best)/Math.max(1,margin*.65)))
 let pick=random()*weights.reduce((a,b)=>a+b,0)
 return choices.find((v,i)=>(pick-=weights[i])<0)||choices.at(-1)
}
// History counts are shared only along a single search path, then undone.
// Board-only cache entries are safe after irreversible moves (no king shuffle).
export function search(s,level=3,teacher=false,recent=[],clock=Date.now){
 const cfg=teacher?{depth:9,ms:900}:levels[level-1]||levels.at(-1)
 const deadline=clock()+cfg.ms,timeout={},cache=new Map(),order=new Map()
 const seen={...s.seen},roots=legal(s.board,s.side)
 let nodes=0,depth=0,leaves=0
 if(outcome(s,roots))return {ranked:[],depth,nodes}
 let ranked=roots.map(move=>({move,score:0}))
 function child(parent,m,d,a,b,ply){
  const board=play(parent.board,m),side=-parent.side,id=key(board,side)
  const endType=endClass(board),endCount=endType?(endType===parent.endType?parent.endCount+1:0):0
  const quiet=!m.caps.length&&Math.abs(parent.board[m.path[0]])===2?parent.quiet+1:0
  seen[id]=(seen[id]||0)+1
  const value=-visit({board,side,quiet,endType,endCount,seen},id,d,-b,-a,ply)
  if(!--seen[id])delete seen[id]
  return value
 }
 function visit(t,id,d,a,b,ply){
  if((++nodes&127)===0&&depth&&clock()>=deadline)throw timeout
  const moves=legal(t.board,t.side)
  if(!moves.length)return ply-100000
  if(drawReason(t,id))return 0
  // Resolve every forced exchange, even if it goes past the nominal horizon.
  const nearDraw=t.quiet===39||(t.endType&&t.endCount===2*Number(t.endType[0])-1)
  if(d<=0&&!moves[0].caps.length&&!nearDraw){
   leaves++
   return evaluate(t.board,t.side)
  }
  const cacheKey=!t.quiet?id+'/'+ply+'/'+d+'/'+t.endCount:null
  const prior=cacheKey&&cache.get(cacheKey)
  if(prior&&(prior.bound===0||(prior.bound>0?prior.score>=b:prior.score<=a))){
   if(!prior.solved)leaves++
   return prior.score
  }
  const first=order.get(id),orig=a,before=leaves
  if(first){
   const i=moves.findIndex(m=>m.path.join()===first)
   if(i>0)moves.unshift(...moves.splice(i,1))
  }
  let best=-Infinity,pick
  for(const m of moves){
   // Principal variation search: first test whether an alternative can improve.
   const narrow=pick&&a+1<b
   let v=child(t,m,d-1,a,narrow?a+1:b,ply+1)
   if(narrow&&v>a&&v<b)v=child(t,m,d-1,a,b,ply+1)
   if(v>best){best=v;pick=m}
   a=Math.max(a,v)
   if(a>=b)break
  }
  if(order.size>=85000)order.clear()
  order.set(id,pick.path.join())
  if(cacheKey){
   if(cache.size>=95000)cache.clear()
   cache.set(cacheKey,{score:best,bound:best<=orig?-1:best>=b?1:0,solved:before===leaves})
  }
  return best
 }
 try{
  for(let d=1;d<=cfg.depth;d++){
   leaves=0
   const next=ranked.map(({move})=>{
    const before=leaves,score=child(s,move,d-1,-Infinity,Infinity,1)
    return {move,score:score||0,solved:leaves===before}
   })
   ranked=next.sort((a,b)=>b.score-a.score||Number(b.solved)-Number(a.solved))
   depth=d
   if(!leaves||ranked[0].score>90000||clock()>=deadline||(!teacher&&roots.length===1))break
  }
 }catch(e){if(e!==timeout)throw e}
 // In a proven drawn ending keep material if an equally certain draw
 // avoids an immediate surrender. Never override a winning tactic.
 let candidates=ranked
 if(s.endType&&ranked[0].score===0&&ranked[0].solved){
  const safe=ranked.filter(v=>{
   if(!v.solved||v.score!==0)return false
   const t=advance(s,v.move),answers=legal(t.board,t.side)
   return outcome(t,answers)||!answers[0].caps.length
  })
  if(safe.length)candidates=safe
 }
 const chosen=teacher?ranked[0]:chooseReply(candidates,level,recent)
 return {ranked,chosen:chosen.move,depth,nodes}
}
