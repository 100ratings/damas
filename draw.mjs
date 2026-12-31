import {key,outcome} from './engine.mjs?v=1.0.10'

function material(board,side){
 const labels=[]
 for(const [kind,noun] of [[2,'dama'],[1,'pedra']]){
  const n=board.filter(p=>p===kind*side).length
  if(n)labels.push(n+' '+noun+(n>1?'s':''))
 }
 return labels.join(' e ')
}
function finalName(s){
 const weight=side=>s.board.reduce((sum,p)=>sum+(p*side>0?2+Math.abs(p):0),0)
 const first=weight(1)>=weight(-1)?1:-1
 return material(s.board,first)+' contra '+material(s.board,-first)+(s.endType==='5:diagonal'?' na diagonal principal':'')
}
function timer(s,limit,elapsed,name,rule){
 const left=Math.max(0,2*limit-elapsed)
 const turns=side=>Math.floor(left/2)+(s.side===side?left%2:0)
 const remaining=Math.ceil(left/2)
 const status=left===0?'Limite atingido':left%2?'Brancas • '+turns(1)+' restantes | Vermelhas • '+turns(-1)+' restantes':remaining===1?'Resta 1 jogada para cada lado':'Restam '+remaining+' jogadas para cada lado'
 return {left,remaining,limit,name,status,rule}
}
export function drawInfo(s,end=outcome(s)){
 if(end?.winner)return null
 const times=[]
 if(s.endType)times.push(timer(s,Number(s.endType.split(':')[0]),s.endCount,finalName(s),
  'A contagem começa quando surge este tipo de final. '+(s.endType==='5:diagonal'?'A dama solitária está na diagonal de a1 até h8. Se sair dela, este limite deixa de valer. ':'')+
  'Se o tipo de final mudar, o jogo reavalia o limite. Para vencer, capture ou bloqueie todas as peças rivais antes do empate. Se estiver em desvantagem, tente manter uma saída até o fim da contagem.'))
 if(s.quiet>0)times.push(timer(s,20,s.quiet,'Só damas se moveram, sem captura',
  'São 20 jogadas por lado usando apenas damas. Uma captura ou o movimento de uma pedra reinicia esta contagem. Procure uma captura se quiser evitar o empate.'))
 times.sort((a,b)=>a.left-b.left)
 const seen=s.seen[key(s.board,s.side)]||1
 const repetition=seen>=2?'Mesma posição • '+seen+'/3 ocorrências':''
 const repeatRule='A posição precisa se repetir três vezes com as mesmas peças nas mesmas casas e o mesmo lado a jogar. As ocorrências não precisam ser consecutivas. Para evitar o empate, escolha outra continuação legal, se houver.'
 if(seen>=3||(!times.length&&seen===2))return {name:'Repetição de posição',remaining:Math.max(0,3-seen),limit:3,repeat:true,status:seen>=3?'Terceira ocorrência, empate':'Mais uma ocorrência resulta em empate',rule:repeatRule,seen}
 if(!times.length)return null
 const [main,other]=times
 return {...main,repetition,rule:main.rule+' O número diminui após uma jogada de cada lado.'+(other?' Também vale o limite de '+other.limit+' por lado ('+other.remaining+'/'+other.limit+' restantes). Vale o primeiro limite atingido.':'')+(repetition?' '+repeatRule:'')}
}

export function renderDraw(s,end,get){
 const box=get('drawBox'),info=drawInfo(s,end)
 box.hidden=!info
 if(!info){box.open=false;return}
 const {remaining,limit,repeat}=info
 box.dataset.tone=remaining===0?'done':remaining===1?'red':remaining===2?'orange':'green'
 get('drawTitle').textContent=remaining===0?'Empate':repeat?'Repetição de posição':'Contagem para empate'
 get('drawCount').textContent=(repeat?info.seen:remaining)+'/'+limit
 get('drawName').textContent=repeat?'Ocorrências da mesma posição':info.name
 get('drawStatus').textContent=info.status
 get('drawRule').textContent=info.rule
 get('drawRepeat').textContent=info.repetition||''
 get('drawBar').style.width=(100*remaining/limit)+'%'
 get('drawTrack').hidden=!!repeat
}
