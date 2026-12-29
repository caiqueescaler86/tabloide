# Gestão de promoções: aprovação, rastreabilidade e pesquisa de imagens

Decisões de escopo de 29/12/2026. Mantém o padrão fixo de 15 produtos (3 linhas × 5 colunas), edição de produtos diretamente na tabela, tema por IA e composição determinística. Duas lojas inicialmente; uma operação, sem SaaS.

## Operação

- Campanha: loja, validade e planilha.
- Produtos: nome, EAN opcional, preços de/por, foto e confirmação na própria tela. Detalhes de origem/direitos disponíveis sem poluir a lista.
- Arte: escolha de tema e referência, geração e revisão do tema; não expor modelo, tokens, JSON ou parâmetros de integração ao operador.
- Conferência final: confirmar diretamente os 15 preços, validade e arte, sem envio para outra pessoa nesta fase. O usuário responsável identificado confirma e libera a mesma versão; os dois eventos são registrados separadamente em uma única transação. Segregação de papéis poderá ser configurada futuramente, se necessária.
- Liberação: somente uma versão aprovada. Registrar liberação e, separadamente, confirmação de divulgação. Exportação por versão, nunca a partir de rascunho.

## Ajustes de interface e prompts

- Histórico acessado por produto oferece retorno ao mesmo item, mantendo edição, filtro e posição na lista. A busca de produtos e histórico inclui um X para limpar e atualiza resultados durante a digitação.
- Arte do tabloide recebe instruções editáveis para IA (estilo, cores, acabamento, ocasião); o prompt completo combina tema e instruções com salvaguardas do layout fixo, sem delegar preços, fotos, logotipo ou conteúdo comercial à IA.
- Após falha da busca convencional, o operador pode informar a falha e personalizar/copiar um pedido de busca por uma fotografia real da variante, peso/unidade e EAN, se fornecido. Nenhuma geração artificial implícita.
- Os textos e a indicação de falha pertencem à versão da campanha. Mudança nas instruções da arte invalida a conferência da arte. A integração automática de IA segue pendente; copiar instruções não executa modelo nem consome tokens.

## Evolução do mockup: planilha, tabela única e biblioteca

- Planilha de ofertas é o ponto de partida, com botão de importação visível em Campanha e Produtos. A leitura do piloto aceita ODS (primeira aba, primeiro bloco DE/POR) e CSV com exatamente 15 registros; EAN opcional. Validade deve ser conferida pelo operador, sem inferir o ano. Arquivos incompatíveis são rejeitados sem substituir o rascunho.
- Todos os campos operacionais de cada produto ficam visíveis em uma única tabela de largura integral: foto/troca, nome, EAN, De/Por, origem/fonte, confirmação e histórico. Sem expandir caixas por produto. Uma confirmação explícita declara identidade, valores, correspondência da foto e autorização de uso; campos de risco continuam validados individualmente. Prévia acessível sob demanda. Pesquisa e retorno ao produto preservam o contexto.
- Biblioteca central de prompts, compartilhada pelas duas lojas, com modelos de arte temática e pesquisa de fotos. Criar, editar, copiar e selecionar uma instrução para a campanha. O texto aplicado é copiado para sua versão, de modo que futuras edições na biblioteca não alterem campanhas anteriores. Modelos da biblioteca são versionados no banco com autor e data.
- Falha na busca convencional é marcada diretamente na linha; um pedido agrupado para a IA reúne somente os produtos marcados, selecionando um modelo salvo uma vez. A busca automatizada segue pendente; copiar o pedido não executa IA. Não reaproveitar imagem pela posição ao importar outra planilha; usar correspondência exata de EAN ou descrição quando possível, e revalidar; caso contrário, deixar sem foto.
- Nesta fase de mockup, não há nova campanha independente após liberação, importação XLSX ou produção comercial. A planilha é analisada no navegador; o nome, indicação de validade e valores são armazenados na versão do banco de teste ao salvar. A origem binária da planilha ainda não é arquivada. A biblioteca persiste no SQLite do protótipo funcional, ou no armazenamento local do navegador quando se abre apenas o HTML.
- Testes locais cobrem as 15 ofertas da planilha ODS histórica, importação CSV, biblioteca, tabelas, versões e fluxos anteriores; a validação visual real em Chrome continua pendente.

## Controles de banco

Catálogo e imagens autorizadas compartilhados; campanhas, preços, histórico e permissões por loja. SQLite central atrás de um servidor é opção para piloto; não compartilhar o arquivo SQLite na rede. Para duas unidades em redes distintas, avaliar servidor central autenticado, HTTPS, acesso restrito por loja e PostgreSQL. Localização, simultaneidade e provisionamento pendentes.

- Usuários identificados, papéis e lojas autorizadas; usuário e horário do evento resolvidos pelo servidor, não digitados manualmente.
- Cada salvamento que altera dados cria uma versão; snapshots anteriores preservam os preços, fotos e validade. Aprovação e liberação referenciam a versão exata. Edições concorrentes usam revisão otimista, sem sobrescrever silenciosamente.
- Trilha de eventos anexável: campanha/loja, versão, autor, instante, ação, motivo e valores antes/depois. Salvar, devolver, aprovar, liberar, confirmar divulgação, comunicar erro e registrar providência são eventos distintos.
- Correção após aprovação: informar motivo/erro; bloquear a versão anterior para futuras exportações (não é possível recuperar arquivos distribuídos); editar uma nova versão, reconferir, aprovar e liberar novamente. Quando a versão anterior já saiu, registrar retirada/substituição ou confirmação de que não chegou a ser divulgada. Encerrar ocorrência apenas com providência registrada e nova versão liberada. Preservar o original e a correção.
- Histórico comercial distingue rascunho, aprovado, liberado, divulgação confirmada e versão corrigida. Pesquisar por nome, EAN (quando disponível), loja e período. Sem registro conhecido não significa nunca promovido.
- Produção: backups testados, retenção, logs protegidos também contra alteração por administrador, autenticação individual, autorização por loja e gestão de sessões. No SQLite do piloto a trilha/snapshots bloqueiam UPDATE/DELETE via triggers, não são prova antifraude contra administrador do arquivo.

## Busca de fotos na web (sem LLM como primeira tentativa)

Fluxo automático proposto: catálogo/cache aprovado → pesquisa web programática sem LLM → candidatos com correspondência de produto e origem → conferir e aprovar. A fonte original pode ser fabricante, fornecedor, catálogo autorizado ou varejista, com validação da permissão de uso; resultado de busca não equivale a fotografia oficial ou licença. Se houver falha/baixa confiança, informar quais produtos não foram encontrados e permitir escolher uma foto manual ou solicitar ajuda de IA. Geração artificial somente como exceção identificada e aprovada. Reutilizar uma foto aprovada e adequada evita repetir buscas, normalização e revisão de proveniência, mas a campanha ainda requer revisão.

Deduplicar consultas por EAN ou descrição comercial completa (marca, variante, gramatura, unidade). EAN ausente não impede busca. Consultar com limite de tentativas e guardar resultados e negativos com validade (não persistir erro transitório indefinidamente). Não raspar indiscriminadamente páginas de resultado de buscadores; usar APIs oficiais/permitidas e fontes autorizadas. EAN/Open Food Facts pode ser uma fonte candidata para alimentos embalados, respeitando as licenças e eventuais direitos do rótulo. A API Custom Search JSON legada do Google está fechada para novos clientes e tem descontinuação anunciada para 01/01/2027; não basear o MVP nela. Seleção de API de busca web e seu orçamento seguem pendentes. Nenhuma API paga sem aprovação.

Links para verificar provedores e licenças:
- https://developers.google.com/custom-search/v1/overview
- https://openfoodfacts.github.io/documentation/docs/Product-Opener/api/
- https://openfoodfacts.github.io/documentation/docs/Product-Opener/api/tutorials/license-be-on-the-legal-side/

## Aceitação

- Operador edita na lista e recebe ações em linguagem comercial; sem apresentação de cache, API, token, JSON, modelo ou detalhes técnicos nas telas de rotina.
- Preço incorreto antes ou depois de divulgação percorre o fluxo de correção; versão anterior e autor/aprovador permanecem acessíveis.
- Um responsável autorizado pode concluir o fluxo sozinho, sem troca de perfil. A confirmação e liberação são registradas atomicamente e não permitem rascunhos incompletos. Registro simultâneo em duas lojas não mistura preços ou históricos.
- Busca da web tem prioridade antes de qualquer IA de pesquisa de produto, e nenhuma imagem candidata/IA é aprovada automaticamente.
- MVP local de teste inclui protótipo privado com SQLite, conta demonstrativa, confirmação direta e ocorrência; testes locais cobrem rastreabilidade, versões, correções e concorrência. Busca web manual por item apenas, sem integração automatizada, novo tema, importação nova, exportação comercial ou implantação multiusuário real. Identidade de teste não é identidade comercial.
