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
export const key=(b,s)=>b.map(p=>p+2).join('')+s;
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
export function outcome(s,moves=legal(s.board,s.side)){if(!moves.length)return {winner:-s.side,reason:'Sem jogadas legais'};if(s.seen[key(s.board,s.side)]>=3)return {winner:0,reason:'Repetição tripla'};if(s.quiet>=40)return {winner:0,reason:'20 lances de dama de cada jogador sem captura ou movimento de pedra'};if(s.endType&&s.endCount>=2*Number(s.endType.split(':')[0]))return {winner:0,reason:'Limite de lances do final'};return null}
export function evaluate(b,side){let v=0;for(let i=0;i<64;i++){let p=b[i];if(!p)continue;let s=Math.sign(p),r=row(i),c=col(i),center=7-Math.abs(r-3.5)-Math.abs(c-3.5),adv=s===1?7-r:r;let val=Math.abs(p)===2?285+center*5:100+adv*5+center*4+(r===(s===1?7:0)?8:0);if(Math.abs(p)===1){for(let dc of [-1,1]){let rr=r+s,cc=c+dc;if(inside(rr,cc)&&b[rr*8+cc]*s>0)val+=5}}v+=s*val}return v*side}
const levels=[{depth:1,ms:40},{depth:2,ms:80},{depth:3,ms:150},{depth:4,ms:250},{depth:5,ms:450},{depth:7,ms:750},{depth:9,ms:1300},{depth:14,ms:2600}];
// A history of moves for this exact position only affects the opponent.
export function chooseReply(ranked,level,recent=[],random=Math.random){
 const best=ranked[0].score
 const margin=Math.abs(best)>90000?0:[125,65,32,20,12,7,3,0][level-1]??0
 const pool=ranked.filter(v=>best-v.score<=margin)
 const fresh=pool.filter(v=>!recent.includes(v.move.path.join()))
 const choices=fresh.length?fresh:pool.filter(v=>!recent.slice(0,Math.ceil((pool.length-1)/2)).includes(v.move.path.join()))
 const weights=choices.map(v=>Math.exp((v.score-best)/Math.max(1,margin*.65)))
 let pick=random()*weights.reduce((a,b)=>a+b,0)
 return choices.find((v,i)=>(pick-=weights[i])<0)||choices.at(-1)
}
export function search(s,level=5,teacher=false,recent=[]){
 const cfg=teacher?{depth:9,ms:850}:levels[Math.max(0,Math.min(7,level-1))],deadline=Date.now()+cfg.ms,tt=new Map();let nodes=0,depth=0;const STOP={};
 const root=legal(s.board,s.side);if(!root.length)return {ranked:[],depth,nodes};
 let ranked=root.map(move=>({move,score:evaluate(play(s.board,move),s.side)}));
 function neg(b,side,d,a,z,ply,q=5){if((++nodes&127)===0&&Date.now()>deadline)throw STOP;
  const ms=legal(b,side);if(!ms.length)return -100000+ply;
  if(d<=0&&(!ms[0].caps.length||q<=0))return evaluate(b,side);
  const k=key(b,side)+'/'+d+'/'+q,old=tt.get(k),orig=a;
  if(old){if(old.flag===0)return old.val;if(old.flag===1)a=Math.max(a,old.val);else z=Math.min(z,old.val);if(a>=z)return old.val}
  let best=-Infinity;ms.sort((x,y)=>evaluate(play(b,y),side)-evaluate(play(b,x),side));
  for(const m of ms){const val=-neg(play(b,m),-side,d-1,-z,-a,ply+1,d<=0?q-1:q);best=Math.max(best,val);a=Math.max(a,val);if(a>=z)break}
  if(tt.size<90000)tt.set(k,{val:best,flag:best<=orig?2:best>=z?1:0});return best
 }
 for(let d=1;d<=cfg.depth;d++){try{const next=[];for(const {move} of ranked){const child=advance(s,move),end=outcome(child);next.push({move,score:end?(end.winner===0?0:99999):-neg(child.board,child.side,d-1,-Infinity,Infinity,1)})}ranked=next.sort((a,b)=>b.score-a.score);depth=d;if(Date.now()>deadline)break}catch(e){if(e!==STOP)throw e;break}}
 ranked.sort((a,b)=>b.score-a.score);const chosen=teacher?ranked[0]:chooseReply(ranked,level,recent)
 return {ranked,chosen:chosen.move,depth,nodes}
}
