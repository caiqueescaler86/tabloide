# Ajustes do Estúdio Ikeda v14 — 29/12/2026

## Ajustes pedidos no teste do operador

- Configurar IA acessível diretamente no menu de todas as telas, logo abaixo de Campanhas. Mantido o atalho contextual na tela de Produtos.
- Preços centralizados independentemente por linha (De e Por) usando largura medida de cada fragmento, não margem fixa. Respeita hierarquia tipográfica, moeda, centavos, risco somente sobre o preço antigo e bloqueia preço que não cabe. Aplica-se a todos os perfis e à exportação PNG.
- Substituída a descrição fixa de 15 produtos no menu por versão e indicação de armazenamento local. Perfis de 9, 12 e 15 produtos continuam disponíveis.
- A busca programática no Wikimedia Commons rejeita metadados que indicam selos, ilustrações e outros conteúdos não fotográficos, além de pimentões de cores misturadas quando a oferta é de amarelo. É uma heurística, não prova de qualidade.
- O prompt de comparação visual rejeita material impresso, cores/variedades incompatíveis e fotos não adequadas ao encarte. Produtos confirmados não são reavaliados automaticamente.
- Produtos → Reavaliar fotos com IA: busca novas candidatas para fotos ainda não conferidas; não requer importar outra vez. Disponível somente quando o serviço de visão informa estar pronto. Se nenhuma alternativa for recomendada pela visão, a foto anterior continua inspecionável, mas é retirada da prévia e não pode ser conferida até nova busca ou substituição. Se o serviço não estiver disponível e não houver rejeição anterior, a candidata existente permanece pendente.
- Chave e franquia continuam locais, com as mesmas proteções do v13; nenhuma chamada de análise visual apenas por abrir Configurar IA.

## Banco de dados

Nesta fase de mockup, **não existe SQLite**. A interface salva campanhas, histórico, catálogo e prompts em localStorage do navegador, no endereço local já utilizado. O acervo privado, chave e contador são arquivos próprios do computador. A atualização preserva formatos e chaves compatíveis com v12/v13. O histórico simulado não constitui trilha de auditoria de produção. Não limpar dados do navegador.

Antes do uso real, planejar migração transacional com backup, histórico de ofertas por loja, versões, aprovações, correções e identidade do operador. SQLite é adequado para um computador/serviço local; para duas lojas em computadores diferentes, utilizar banco acessado via um serviço compartilhado, sem compartilhar diretamente o arquivo SQLite por rede.

## Validação local

- 19 testes Python: busca, filtragem de metadados, acervo e visão simulada.
- 48 combinações de preços: teste Node independente, sem fontes/ativos privados.
- Render Canvas com fontes locais: perfis Feira, Saudável, Churrasco e Loja geral; grades de 3, 4 e 5 colunas, valores exatos e revisão de layout.
- Regressão de interface/importação, navegação histórica, biblioteca e módulos; em ambiente simulado, abertura de configuração a partir da tela Campanhas, busca e reavaliação de candidatas antigas.
- Nenhum token real, chamada de IA externa, API paga ou GitHub Actions usados na validação. Qualidade efetiva das fotos depende das fontes e do teste do modelo com chave Free Tier do operador.
