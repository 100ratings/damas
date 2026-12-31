import {position} from './engine.mjs?v=1.0.11';
const L=(title,text,pieces,task,target,solution)=>({target,solution,title,text,board:position(pieces),task});
export const lessons=[
L('01. Primeiro movimento','A pedra branca anda para cima, uma casa diagonal por vez. As vermelhas avançam no sentido oposto.',{c3:1,h6:-1},'Encontre uma jogada legal'),
L('02. Captura para trás','A pedra pode capturar para trás, mesmo que não possa andar para trás sem capturar.',{d4:1,c3:-1,h6:-1},'Capture a peça atrás de você'),
L('03. Lei da maioria','Se houver caminhos de captura diferentes, escolha aquele que toma mais peças, independentemente do valor delas.',{b2:1,c3:-1,e5:-1,g3:1,f4:-1,h8:-1},'Faça a sequência com mais capturas'),
L('04. Captura dupla','Antes de começar uma captura, observe todas as casas de aterrissagem e as próximas vítimas.',{b2:1,c3:-1,e5:-1,h8:-1},'Capture duas peças no mesmo lance'),
L('05. Coroação','Chegar à última fileira ao concluir o lance transforma uma pedra em dama.',{c7:1,h6:-1},'Promova a pedra'),
L('06. Dama de longo alcance','A dama percorre qualquer quantidade de casas vazias na diagonal e pode escolher onde pousar depois de capturar.',{a1:2,d4:-1,h6:-1},'Capture com a dama'),
L('07. Controle do centro','Peças centrais tendem a ter mais mobilidade. Não avance sem observar as respostas adversárias.',{b2:1,d2:1,f2:1,c5:-1,e5:-1,g5:-1},'Procure a melhor jogada segundo o motor'),
L('08. Proteção das peças','Peças apoiadas podem dificultar capturas e permitir recapturas. Observe as diagonais de apoio.',{b2:1,c3:1,e3:1,d6:-1,f6:-1,h6:-1},'Escolha uma jogada que preserve suas peças'),
L('09. Ameaça de promoção','Uma pedra próxima da coroação pode obrigar o adversário a desviar suas peças.',{c5:1,g7:1,b8:-1,h4:-1},'Compare as opções, procure a melhor'),
L('10. Sequência forçada','Uma captura pode obrigar a peça a continuar em outra direção. Calcule todo o caminho antes de iniciar.',{c3:1,e3:1,g3:1,d6:-1,f4:-1,h6:-1},'Encontre a melhor opção calculada'),
L('11. Combinações','Calcule todas as etapas, inclusive quando a sequência muda de direção.',{b2:1,c3:-1,e5:-1,e7:-1,g7:-1},'Execute a captura máxima'),
L('12. Finais','A dama tem muita mobilidade, mas é importante impedir a fuga ou a captura de suas próprias peças.',{a1:2,c5:2,h6:-1},'Encontre a melhor jogada segundo o motor'),
L('13. Napoleão','Duas entregas seguidas alinham as peças vermelhas para uma captura em cadeia.',{f4:1,h4:1,g3:1,h2:1,f6:-1,h6:-1,b2:-1},'Encontre a primeira entrega','f4e5','f4 → e5, f6×d4, h4 → g5, h6×f4, g3×e5×c3×a1'),
L('14. Requebrada','Use a captura obrigatória para deslocar duas pedras adversárias e abrir o caminho até a coroação.',{f4:1,e3:1,d2:1,f2:1,c1:1,g1:1,c7:-1,e7:-1,g7:-1,h6:-1,g5:-1,a3:-1},'Encontre a primeira entrega','e3d4','e3 → d4, g5×e3×c5, c1 → b2, a3×c1×e3, f2×d4×b6×d8×f6×h8'),
L('15. Pulo do Gato','Uma recaptura para trás libera a passagem para a tomada decisiva.',{b4:1,c3:1,b2:1,d2:1,a1:1,g7:-1,a5:-1,e5:-1,f4:-1},'Prepare a recaptura para trás','d2e3','d2 → e3, f4×d2, c3×e1, a5×c3, b2×d4×f6×h8')
];
