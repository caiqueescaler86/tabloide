# Estúdio Ikeda v17 — piloto compartilhado

A v17 mantém o aplicativo local v16 (Windows, Python, localhost) e adiciona a versão web. A interface, biblioteca, planilha, famílias de campanha, regras de layout 9/12/15 produtos, seleção de fotos, tratamento de fundo, revisão, ocorrências, histórico e exportação PNG são derivados do código local. O gerador de cabeçalho continua sendo a simulação local já existente; não existe nova integração de geração de arte paga.

## Arquitetura

- GitHub Pages serve somente `web/`: HTML, JS, CSS e a URL/chave publicável do Supabase. Não contém planilha, imagens, fontes do acervo, histórico, chaves secretas ou informações reais das campanhas.
- Supabase Auth por link de e-mail e lista privada de membros. Usuários autorizados veem as duas lojas do piloto. Separação por loja/perfil é uma evolução, não se presume implementada.
- Postgres: estado compartilhado com revisão otimista, auditoria por usuário e hora do banco, snapshots de alterações de campanhas, conferência e correções. Não é possível substituir a versão de outra pessoa silenciosamente. Estado JSON reaproveita o modelo v16; não há SQL local.
- Storage privado `ikeda-assets`: arquivos identificados pelo SHA-256, sem substituir arquivos existentes. Fotos originais/tratadas, cabeçalhos, fontes e demais imagens são deduplicados; metadados ficam no banco.
- Edge Function `ikeda-search`: catálogos públicos, filtros de descrição/EAN/variante, Commons restrito, seleção visual opcional Gemini com regras de qualidade, sem reconstruir embalagens. Sem IA, retorna candidata para revisão. Restrição de fontes, tamanho, tempo e autorização. Limites do Estúdio: 100 buscas/dia, 20 avaliações Gemini/24h compartilhadas, 6 s entre avaliações. Uma falha do provedor pausa a IA por 24h. Não há recurso de IA paga nem substituto automático.
- O operador confirma fotos/preços, arte, validade e motivo de aprovação. Históricos do arquivo anterior são marcados pela auditoria como importação histórica; a gravação oficial do novo sistema começa na primeira revisão. Não se assume prova de divulgação passada.

## Implantação gratuita

1. Criar um projeto no plano Free em São Paulo (somente com autorização do proprietário). Aplicar `supabase/migrations/202612290001_ikeda_v17.sql`. Cadastrar primeiro administrador em `ikeda_members` pelo SQL Editor, não no GitHub. Criar/convidar usuário Auth com e-mail correspondente. Configurar Authentication → URL Configuration: Site URL e Redirect URL para `https://caiqueescaler86.github.io/tabloide/`. O SMTP padrão gratuito limita destinatários/envios; para outros operadores, configurar SMTP autorizado ou o fluxo suportado de convite. Não colocar email/senha ou chave de serviço no repositório.
2. Implantar `supabase/functions/ikeda-search/index.ts` com autenticação no corpo (verifica o token via Auth e a lista de membros, inclusive com chaves publicáveis modernas). Configurar os segredos no painel Supabase Edge Functions → Secrets: `GEMINI_API_KEY` (somente chave de projeto sem faturamento) e `GEMINI_FREE_CONFIRMED=true`. Sem esses segredos, busca web funciona sem IA. O teste de conexão usa GET do modelo. Não enviar a chave pelo formulário da página nem pelo GitHub.
3. Preencher `web/config.js` somente com URL e chave publicável (não service_role, não chave secret). `python cloud/build.py` gera a página e adaptador do app a partir da fonte local. Testar localmente. Configurar GitHub Pages → Source: GitHub Actions. O workflow `pages.yml` só publica a pasta pronta; não executa testes nem serviços externos pagos. Não publicar dado privado.
4. O plano gratuito tem limites e pode pausar projetos por inatividade; monitorar e fazer backups. Não ativar cobrança/upgrade automático. O uso de Gemini Free Tier deve ser confirmado no projeto Google; o limite do Estúdio não é garantia da franquia do Google.

## Migrar sem perder as campanhas

1. No computador onde usa a versão atual, execute `Atualizar.cmd` e `Iniciar.cmd` na mesma pasta. Não apague `estudio/private` ou dados do navegador. Use a mesma URL localhost/porta e perfil do navegador.
2. Na barra lateral, clique em “Exportar para nuvem (v17)”. O arquivo `Ikeda_Migracao_v17.json` inclui o acervo e fontes, catálogo, fotos arquivadas, todos os tabloides e histórico, prompts, templates e padrão de fotos. Não inclui chave Gemini. Quando houver foto original faltando, a exportação falha explicitamente. Guarde esse arquivo privado.
3. Abra a URL do Pages, entre com o e-mail autorizado, escolha o arquivo de migração e importe. A importação inicial exige administrador e só cria o banco vazio; não substitui um acervo existente. Fotos são armazenadas em Storage privado. Confirme as campanhas antigas, catálogo e modelos. Não apague versão local.
4. Faça um teste com duas sessões antes de usar em produção. “Atualizar dados” recarrega o estado compartilhado; o sistema bloqueia conflito de revisão e oferece exportação de backup. Não há merge automático nem edição offline. “Auditoria do banco” mostra as últimas revisões e autores reais. Backup exporta dados privados portáveis para outra instância, sem reinserção sobre banco já existente.
5. Para transferência futura, exporte o estado, os objetos Storage e o banco de auditoria via ferramentas de backup PostgreSQL/Supabase. A exportação da interface não inclui a auditoria SQL completa, usuários Auth nem os segredos; inventarie e migre esses separadamente.

## Testes

- `cd estudio && python -m unittest discover -q`: 27 testes locais.
- `node estudio/test_price_layout.cjs`, `node estudio/test_vision_ui.cjs`, `node estudio/test_photo_pipeline.cjs`: testes existentes.
- `node cloud/test_edge.cjs`: validações da Edge Function, autenticação e filtros, sem chamadas externas (Node 24).
- `node cloud/test_cloud_model.cjs caminho/Ikeda_Migracao_v17.json`: integração do adaptador com API simulada, acervo privado, reabertura em sessão independente, revisão concorrente e referências estáveis. Não publicar a fixture.
- `node cloud/test_cloud.cjs caminho/Ikeda_Migracao_v17.json`: teste em navegador Playwright opcional, exige Chromium funcional. A validação em navegador e ambiente real é necessária antes de operar comercialmente.

## Limitações do piloto

Ainda não há geração de cabeçalhos por modelo de imagens real (simulação preservada), nem importação de uma planilha histórica sem primeiro instalar/importar o acervo. Nenhum EAN novo foi inventado. O endereço das lojas e os módulos existentes vêm do acervo. A autenticação e a política de acesso devem ser verificadas contra o projeto real, e a versão web deve ser testada com dois operadores antes de substituir o fluxo local.

## Evolução da arquitetura de IA — decisão de produto

Gemini é o provedor inicial de visão para o piloto gratuito, não uma dependência exclusiva. Manter a interface e o padrão visual Ikeda independentes de fornecedor/modelo. Próximos adaptadores previstos: API OpenAI (modelos com visão) e API Anthropic (Claude com visão), após validação de acesso e autorização de custos. Não foram integrados nesta versão.

Separar capacidades: (1) pesquisa programática de fotos reais e cache/acervo; (2) curadoria visual por um provedor com visão; (3) geração da arte temática por um provedor de imagens compatível. Nem todo provedor suporta todas as capacidades. Usar seleção explícita de provedor e modelo por capacidade; não exigir que um mesmo modelo execute todas as tarefas. A biblioteca de prompts e critérios de identidade/qualidade deve permanecer comum, com adaptação técnica por provedor e retorno normalizado (identidade, nota, motivo, fonte, rejeição). Registrar provedor, modelo, versão do prompt, resultado, consumo e momento de execução na auditoria. Chaves exclusivamente em secrets do servidor, nunca no navegador ou no GitHub.

Gemini permanece padrão durante o teste gratuito. Não ativar outro provedor, consumo pago ou fallback automático para APIs pagas sem autorização explícita e orçamento definido. O limite de consultas do Estúdio é adicional ao limite real de cada fornecedor. Validar o mesmo conjunto de fotos de referência com cada modelo antes de escolher um padrão de produção. Mantém-se confirmação humana e prioridade de fotos originais.
