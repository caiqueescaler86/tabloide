# Direção artística e padrão visual

## Referência de qualidade

As três artes anteriores de Ano Novo e WhatsApp foram indicadas pelo solicitante como exemplos de qualidade. O conjunto definitivo de artes de referência será enviado pelo supermercado. A geração de arte temática já demonstrou viabilidade visual; resta validar repetibilidade, custo e integração em diferentes campanhas.

- Acabamento de designer publicitário, não aparência genérica de IA.
- Título volumétrico/3D quando fizer sentido, tipografia hierárquica e leitura imediata.
- Paleta e elementos decorativos coerentes com a data comercial. Evitar excesso visual, distorção e textos inventados.
- Reservar área para a validade, grade de 15 produtos e rodapé. Não solicitar ao gerador de imagem que invente preços, texto legal, produtos ou logotipos.
- Logotipo e rodapé oficiais são ativos separados, inseridos/revistos pelo compositor; o primeiro protótipo reaproveita recortes de uma arte existente, não os redesenha.
- 5 colunas iguais, 3 linhas iguais; cards consistentes, imagens com proporção preservada e preços de/por com alto contraste.
- Descrição e unidade devem permanecer legíveis; nunca cortar informação em silêncio.
- Composição deve adaptar geometria a diferentes formatos sem mudar o número de produtos da página padrão. Status e impressão só após definir formato.

## Imagens de produto

Priorizar foto oficial ou autorizada para uso comercial. Depois verificar variante, peso, embalagem, unidade e integridade. Padronizar tamanho e margens (referência inicial: PNG transparente, 600–800 px, quando adequado); permitir JPEG/WebP como entrada. Remoção de fundo local e sem gerar novos elementos da embalagem. Manter original e derivada; não confundir foto candidata com aprovada.

Status: `missing`, `candidate`, `reference_only`, `generated_pending`, `approved`. Origem separada de status (inclusive IA gerada). Mesmo após aprovação, registrar origem real/gerada e autorização.

Se imagem gerada por IA for excepcionalmente usada, informar na revisão e na comunicação/peça conforme definido pelo mercado. Não gerar imagem silenciosamente. Validação de fidelidade, direito e divulgação são obrigatórias.

## Aceitação

Erros de preço/descrição/validade bloqueiam. Foto errada, ilegível, sem origem, sem autorização ou inconsistência de marca bloqueiam a publicação. Aprovação artística humana compara a peça às referências (título, acabamento, luminância, legibilidade, densidade, coerência). A pontuação proposta previamente é apenas hipótese, não KPI acordado.

## Padrão visual reutilizável — revisão 1.0 (mockup v10)

A referência comercial aprovada define o nível de acabamento. A composição não é uma imagem inteira gerada por IA: o gerador recebe o tema, o prompt editável e um contrato visual invariável. A integração futura deve resolver os IDs das referências para os ativos autorizados e enviá-los como contexto de qualidade, não para repetir a temática sazonal. Produtos, datas, valores, logo e rodapé são dados do compositor.

### Contrato visual
- Exportação vertical 1080 × 1544 px; cabeçalho em largura integral, 1080 × 494 px (2,19:1); tolerância de proporção de 4% e resolução mínima 960 × 430 px. Preservar título, margens de segurança e proporção; solicitar cabeçalho novo quando inválido.
- Validade legível em faixa de 38 px. Exatamente 15 produtos em 5 colunas × 3 linhas. Área branca contínua com separação discreta, gênero comercial, sem grade técnica.
- Tipografia condensada e hierarquizada. Nomes em até duas linhas, tamanho mínimo 22 px no arquivo de 1080 px; unidade associada ao número. Bloquear a conferência se não couber, em vez de omitir a informação.
- Fotografias com proporção original, recorte conservador de bordas claras/transparência somente na composição, ancoragem junto ao preço. A fonte original não é alterada. Qualidade da embalagem, vista frontal, resolução, variante e autorização são conferidas pelo operador; recomendar troca quando resolução ou presença visual forem limitadas.
- Etiquetas arredondadas de 66 px, linha de preço original riscado e valor promocional unido à moeda. Cor da etiqueta e moldura adaptadas à paleta temática; contraste mínimo 4,5:1 para valores e texto sobre etiqueta. Cores inválidas recebem paleta segura.
- Rodapé modular com logotipo original, cartões selecionáveis individualmente, loja, redes sociais e aviso ilustrativo. Texto deve caber; nenhum dado comercial deve ser inventado ou cortado silenciosamente. Blocos desativados devem deixar espaço aos demais.
- Toda alteração de produto, preço, validade, arte ou módulos invalida a conferência aplicável. A conferência salva a identificação do padrão visual e usa a rastreabilidade de versões já existente.

### Fluxo no mockup
1. Escolher prompt salvo, editar o tema, gerar candidato sem alterar campanha.
2. Ver o tabloide inteiro, ampliar e inspecionar o resultado; aplicar somente após conferir o formato do cabeçalho. Campanha sem produtos pode salvar o template, mas não confirmar a arte final.
3. Conferir o painel de qualidade: erros técnicos impedem marcar a arte como conferida; avisos de resolução/presença e avaliação de acabamento são humanos. A confirmação final reexecuta o teste.
4. Prévia e PNG de teste usam o mesmo compositor. O fluxo de aprovação e histórico continua simulado; não há publicação comercial.

### Validação
Testes locais executados com Canvas e DOM simulado: Ano Novo, Feirão e três temas esquemáticos (Natal, Páscoa, Feira de frescos); mesmos 15 preços e caixas de preço; troca de tema preserva produtos/fotos; erro de cabeçalho, descrição longa, ausência/foto desatualizada e preço anômalo; contraste de paleta clara corrigido; exportação PNG e regressões de campanha/prompt/cartões. Não foi possível executar Chromium real no ambiente atual (executável indisponível).

O provedor ainda é uma simulação local, sem chamadas pagas, geração artística real ou busca web automatizada. A validação de geometria não mede estética, fidelidade das embalagens nem garante uma imagem de IA sofisticada. A etapa futura deve testar candidatos reais em diferentes sazonalidades contra referências aprovadas, com revisão humana, antes de automatizar a publicação.

## Famílias de campanha — mockup v11 (29/12/2026)

Referências de artes recebidas do solicitante em 29/12/2026. Os dias informados são o calendário recorrente proposto para a operação; a validade real é sempre conferida pelo operador. As peças contêm 9 ofertas nos três temas semanais e 15 na arte geral/sazonal. A contagem de cada campanha vem da planilha, não da imagem de referência.

| Família | Janela | Formato observado | Direção visual |
|---|---|---|---|
| Feira / Verde | Seg–Ter | 3 colunas × 3 linhas (9) | Hortifruti, verde/amarelo, folhas, etiquetas orgânicas e fundo claro |
| Saudável | Qua–Qui | 3 × 3 (9) | Alimentação e bem-estar, referência verde/amarela e etiquetas azul-escuras |
| Churrasco | Sex–Sáb | 3 × 3 (9) | Faixa lateral decorativa de madeira/gastronomia, título robusto, preços azul-escuros e amarelos |
| Loja geral / sazonal | Ainda não mapeada | 5 × 3 (15) | Grande cabeçalho sazonal e composição comercial já definida |

Domingo e periodicidade da campanha geral ainda não mapeados. A importação do mockup aceita 9, 12 ou 15 ofertas (3, 4 ou 5 colunas por 3 linhas); 12 é uma flexibilidade técnica ainda não confirmada operacionalmente. Nunca omitir itens para encaixar a grade. Ao importar quantidade diferente, confirmar substituição; manter campanhas anteriores e catálogo. As datas sugeridas são opcionais.

### Padrão visual 2.0

- A família de campanha determina geometria, paleta, forma das etiquetas, posição dos nomes e referências visuais do prompt. A quantidade de ofertas determina colunas. Há referências completas privadas acessíveis no mockup; não são ofertas atuais.
- Cabeçalhos de teste: loja geral 1080 × 494, feira 1080 × 364, saudável 1080 × 532, churrasco painel direito 820 × 230 e faixa lateral decorativa separada. A validação de proporção segue a família. Recorte exclusivamente da arte temática de referência permite testes; não reutilizar preços, datas ou embalagens dos tabloides históricos como dados atuais. Cabeçalhos com identificação de uma loja devem ficar restritos àquela loja.
- Churrasco usa fundo claro na área de ofertas nesta revisão para preservar as fotografias existentes de fundo branco; o acabamento escuro da referência deve ser testado após padronização de transparência/recorte das fotos. A faixa lateral é um exemplo decorativo reaproveitado da referência até o gerador real estar disponível.
- Biblioteca armazena prompts Feira, Saudável e Churrasco; regras comuns de qualidade são adicionadas a cada solicitação. Não enviar produtos, valores ou dados comerciais ao gerador artístico. Provedor futuro deve resolver referências privadas autorizadas pelo ID e receber apenas as imagens de referência necessárias.
- Testes locais de DOM/Canvas: criação por família, sugestões de datas, 9 produtos importados, manutenção de 15 anteriores, histórico de mudança de quantidade, 3/4/5 colunas, preços invariantes, recortes dos cabeçalhos das referências, proteção de logo por loja e simulação de prompt por família. Geração real de imagens continua pendente; o objetivo é experimentar um provedor com custo zero, sem cobrança automática.
