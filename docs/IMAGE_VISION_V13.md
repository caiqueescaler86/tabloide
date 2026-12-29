# Seleção visual multimodal — v13

## Decisão

Usar Google Gemini Developer API, modelo `gemini-3.1-flash-lite`, que admite entradas de imagem, saída textual/estruturada e opção Free Tier na tabela oficial de preços. Não contratar APIs; o operador gera a chave de um projeto sem faturamento. O aplicativo não consegue determinar pela chave se há cobrança habilitada. O uso da franquia depende dos limites/eligibilidade do projeto. Não usar ferramentas de grounding/busca do modelo; a IA recebe apenas imagens candidatas já coletadas pelo serviço existente.

## Pipeline

1. Reutilizar acervo por identidade normalizada (EAN/descrição). Nenhuma chamada de IA para fotos já existentes no catálogo durante importação.
2. Para pendências, consultar os catálogos públicos já previstos no v12. Selecionar no máximo três imagens distintas e limitar duas por fonte inicial. Validar identidade textual/EAN/quantidade, host HTTPS, MIME/assinatura e limite de bytes. Deduplicar URL e conteúdo.
3. Sem chave ou em pausa, conservar comportamento programático: primeira candidata disponível, nunca apresentada como selecionada pela IA.
4. Com IA ativa, fazer uma única chamada por produto com as imagens reais em `inlineData`. Prompt trata títulos/imagens como dados não confiáveis e exige comparar marca, variante, peso e tipo. A saída em JSON contém qualidade 0–100, identidade compatível/incerta/incompatível e justificativa por foto.
5. Validar estritamente IDs/enum/notas. Deterministicamente escolher maior nota entre compatíveis com nota >=70. Se nenhuma for elegível, nenhuma nova foto é inserida e produto segue pendente. Se a API falhar, exibir candidatura manual sem alegar avaliação por IA.
6. Persistir origem, URL, status, motivo, nota, modelo, quantidade e resumo de avaliações com o restante da campanha no armazenamento local. A revisão e autorização de uso continuam humanas. Ações de reavaliação de foto candidata existente preservam a imagem atual se a nova análise não selecionar outra.
7. A apresentação comercial permanece determinística; não sintetizar embalagem nem modificar a identidade do produto.

## Segurança e custo

- Chave inserida via campo senha em Configurar IA, confirmação explícita de projeto Free Tier sem faturamento. Chave enviada apenas ao serviço loopback, guardada em `estudio/private/vision.json` (gitignored; permissões restritas em sistemas que as suportam), utilizada no cabeçalho do único endpoint HTTPS fixo; sem echo, logs, query string ou front-end persistente. Arquivo local não é um cofre criptografado.
- Um modelo fixo, até três imagens/chamada e limite local de 20 tentativas em 24h móveis independente da chave. Registro de tentativa antes do HTTP e contador em `private/vision_usage.json`, sobrevivendo à reinicialização; sem reiniciar contador ao alterar chave. Intervalo mínimo de 6s; 429 pausa 24h, erro de acesso pausa; sem retries ou fallback pago. O limite local não garante gratuidade caso o operador selecione um projeto faturado.
- Free Tier pode usar conteúdo para melhoria dos serviços. Somente descrição/EAN e títulos/fotos públicas coletadas são enviados; sem planilhas completas, preços, dados de loja, operador ou fotos privadas previamente aprovadas.
- As fotos de varejo exigem verificação de identidade e autorização comercial. O modelo não concede direitos nem comprova embalagem/GTIN.

## Testes

- 18 testes unitários: 10 anteriores e 8 novos (chave/consentimento, melhor foto compatível, rejeição, JSON inválido, cap persistente/troca de chave, 429, shortlist/erro, deduplicação).
- HTTP local: controle de origem, sem vazamento de chave, configuração, escolha visual simulada, contador e desativação.
- Regressões JS da interface/importação/reaproveitamento e composição das famílias: aprovado; metadados de visão persistidos e status de rejeição representado.
- Nenhuma chamada real ao Gemini neste ambiente e nenhuma chave real utilizada. A seleção real e a disponibilidade das fontes devem ser testadas no PC do operador. Não executar GitHub Actions.

## Teste de aceitação

Atualizar pelo Git, manter o acervo v12; gerar chave em Google AI Studio (Free Tier sem faturamento), configurar na tela Produtos, importar Feira com 9 itens novos. Observar nota e justificativa, contagem de chamadas, pendências, qualidade da foto e tempo. Repetir com itens reaproveitados e confirmar que não há nova chamada ao modelo. Se não encontrar fotos candidatas, a IA não será chamada.

## Referências oficiais

- https://ai.google.dev/gemini-api/docs/pricing
- https://aistudio.google.com/docs/models/gemini-3.1-flash-lite
- https://ai.google.dev/gemini-api/docs/api-key
- https://ai.google.dev/api/generate-content
- https://ai.google.dev/gemini-api/docs/billing
