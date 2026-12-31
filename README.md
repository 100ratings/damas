# Damas | Escola de jogo

PWA estática em português para praticar damas brasileiras de 64 casas. Serve-se a raiz por HTTP (por exemplo, `python -m http.server 8000`), sem dependências nem servidor de aplicação. Testes: `node --test *.test.mjs`.

## Motor e decisões

Motor próprio em JavaScript, rodando em Web Worker, com negamax, poda alfa-beta, aprofundamento iterativo, cache de busca e extensão de capturas. Avaliação heurística por material, centro, avanço e apoio. Cinco níveis controlam o tempo de busca e introduzem variação nos mais fáceis. Não há rating Elo validado nem base de finais. O motor usa uma estimativa posicional, não uma prova da melhor jogada; a pesquisa interna acompanha os mesmos empates implementados na partida.

Regras de movimento baseadas em [CBJD (2013)](https://midiasstoragesec.blob.core.windows.net/001/2019/04/cbjd-regras-damas-010113.pdf), empates de competição consultados em [CBD CODEX 2020, art. 59](https://ratingdamas.org/assets/pdf/CODEX_2020.pdf). Implementados: repetição tripla, 20 lances de dama por jogador, finais simples com 2 ou 5 lances, final com dama solitária na grande diagonal. A condição especial de bloqueio de pedras do artigo 59-F e arbitragem/relógios não estão implementadas; a contagem de finais é automatizada e simplificada.

Alternativas avaliadas: [pydraughts](https://github.com/AttackingOrDefending/pydraughts) (MIT, biblioteca Python com suporte Brasileiro, não é um motor de força independente para navegador); Scan e Kingsrow internacional (não são diretamente uma solução Brasileira 8x8 estática). Preferimos motor próprio sem dependências para funcionar offline. Uma comparação independente com pydraughts e testes de força são etapas futuras.

O professor inicia automaticamente a cada turno humano. Dicas destaca o primeiro lance e o toque numa opção seleciona a peça de origem. Analisar usa uma busca independente do adversário, por até 15 segundos em cada turno humano até desativar ou encerrar a partida, com extensão de tomadas e verificação de empates a cada posição. Desativar mantém a última profundidade completa. Jogar ou sair da aba encerra a busca. Uma vitória calculada ou árvore resolvida também permite parar. O processamento prolongado pode consumir bateria.

Os avisos descrevem variantes possíveis, não cobrem todos os golpes. O reconhecimento inicial inclui combinações diretas 2×1 e 3×2 com entrega identificada, tomadas em cadeia e coroações. Referência de nomenclatura: [ABC do jogo de damas](https://www.damasciencias.com.br/biblioteca_virtual/livros-pdf/abc_jogo_de_damas_1.pdf).

O curso tem 15 exercícios. Os três últimos treinam o primeiro lance de Napoleão, Requebrada e Pulo do Gato, com base nos diagramas 28 (adaptado), 31 e 34 do ABC acima. Os alertas com esses nomes exigem cinco lances com trajetórias correspondentes nas variantes calculadas. Aceitam translação e rotação de 180 graus. O reconhecimento é parcial e uma variante pode depender da resposta adversária.

Interface de autoria própria com referência de paleta verde, peças brancas/vermelhas; nenhum código ou ativo do PlayOK redistribuído. O RAR continha Damas.html e recursos salvos da página, inclusive scripts externos. A PWA usa viewport-fit=cover, safe-area insets, standalone, ícones PNG, shell offline e verificação de atualização apenas na inicialização real ou clique manual. A versão remota é consultada sem cache, com proteção contra loop e armazenamento local preservado. Testar Safari instalado no iPhone real e propagação de versões do Pages.

## Publicação

GitHub Pages: Settings > Pages > Deploy from a branch > main > / (root). URL esperada: https://100ratings.github.io/damas/

Versão 2.0.0. Coordenadas nos quatro lados, com a mesma identificação de cada casa nos lados opostos e inversão ao girar o tabuleiro; velocidade do adversário configurável (mínimo de 450/1500/2800 ms de espera a partir do início do cálculo, animações de 180/300/500 ms por salto), destaque verde-claro original (#91ad67), sem borda, em todo o percurso. Respeita preferência de movimento reduzido.

## Interface 2.0.0

Professor ao lado do tabuleiro no desktop e abaixo no celular. Toque em uma opção para visualizar o percurso dourado, ou na recomendação para voltar à sugestão principal. O rastro verde marca o lance anterior. Lances e configurações ficam em seções recolhíveis.

## Contador de empate

Abaixo do tabuleiro, a contagem mostra rodadas restantes e, quando os lados têm quantidades diferentes, as jogadas individuais. Toque no painel para ler a regra. O timer mais próximo tem prioridade e a repetição é expressa em ocorrências. As informações derivam dos mesmos contadores usados pelo motor, sem gravação adicional.

### Professor ofensivo (2.0.0)

A cada posição, o professor examina as respostas legais a cada lance, incluindo desvios da linha principal. Busca tomadas, coroações e contra-ataques e confere a recaptura imediata. Entre avaliações idênticas preserva primeiro empates resolvidos e depois prefere a iniciativa tática. O plano usa até nove meios-lances da linha principal e pode indicar sacrifício, saldo de peças, bloqueio e coroação. As armadilhas condicionais mostram uma possível defesa. A triagem tática curta não prova vantagem duradoura. 

### Partidas e revisão (2.0.0)

As brancas começam. Em Configurar partida, a preferência vale a partir da próxima partida contra o computador. Alternar troca a cor a cada nova partida, inclusive se a anterior for abandonada. Recarregar mantém o lado salvo. Partidas antigas consideram o jogador como brancas. A revisão permite navegar pelos lances sem substituir a partida salva.

O computador guarda localmente até 256 pares de posição e resposta e favorece alternativas ainda não usadas. A margem de avaliação diminui com o nível. No nível profissional e em resultados decisivos calculados, a variedade fica restrita às opções com a mesma pontuação máxima. O professor não usa sorteio.

### Motor 2.0

O nível Profissional faz aprofundamento iterativo com busca de variação principal por até 15 segundos, sem teto fixo de profundidade. Pode parar antes ao resolver uma posição, encontrar vitória ou só haver uma escolha. Só usa iterações completas. Os quatro níveis anteriores têm orçamentos de 80, 300, 1.000 e 3.500 ms. A velocidade da animação é independente do tempo de cálculo.

A avaliação inclui mobilidade diagonal, perigo de captura, apoio, pedras bloqueadas, caminhos de coroação e controle da diagonal principal em finais. O motor prolonga capturas obrigatórias e verifica o último turno dos limites de empate. Após movimentos reversíveis de dama, o histórico impede reaproveitar pontuações apenas pela disposição das peças. Em finais com empate comprovado, prefere preservar material se possível. Sem base exaustiva de finais nem classificação de força medida.

As preferências de 1 a 8 migram para 1, 1, 2, 3, 3, 4, 4, 5. O histórico conserva o número anterior no campo originalLevel.
