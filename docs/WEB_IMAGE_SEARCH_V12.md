# Busca de imagens web — mockup v12

## Escopo
Experimento local sem API paga, sem tokens de IA e sem banco compartilhado nesta etapa. O pacote privado v12 mantém a interface e o motor determinístico do v11, adicionando `server.py` (Python 3, biblioteca padrão) e `Iniciar.cmd`. Artes, fotos e planilhas de teste permanecem fora do repositório público.

## Fluxo
1. Importar ODS/CSV e validar descrição, EAN opcional e preços.
2. Reutilizar foto do catálogo local somente quando houver correspondência de identidade.
3. Consultar sequencialmente os itens sem foto atual via POST local.
4. Tentar a Legacy Search API pública VTEX de catálogos de varejo (Super Muffato e Coop), por EAN se preenchido ou descrição. Filtrar por identidade textual e peso/volume. Não atribuir origem oficial do fabricante.
5. Para hortifruti explicitamente mapeado, tentar Wikimedia Commons, apenas CC0/domínio público reportado pela fonte.
6. Foto localizada: baixar bytes sob limites e validar formato JPG/PNG/WebP, redimensionar sem recriar a embalagem, registrar página, URL da foto, título, provedor, licença declarada e tentativas. Marcar como candidata sem autorização.
7. Diferenciar ausência de correspondência e indisponibilidade; oferecer pesquisa manual e instruções copiáveis para IA. Nenhuma chamada a IA foi ativada.
8. Conferir e salvar. Catálogo e histórico continuam no armazenamento local do navegador; não há publicação real.

## Segurança e privacidade
Servidor vinculado exclusivamente a 127.0.0.1:8765; valida Host, Origin, POST JSON e cabeçalho próprio. Fontes HTTPS fixas, validação de redirecionamento e limites de tamanho; tempo máximo por chamada e pausa após erro/limitação de fonte. Sem CAPTCHAs contornados, scraping genérico do Google, credenciais, armazenamento de preço por terceiros ou upload da planilha inteira. Envia somente descrição/EAN dos itens pesquisados. Fotos de varejistas não implicam direito de uso comercial; conferência continua obrigatória.

## Testes e situação
- 7 testes unitários do serviço: identidade/quantidade/EAN, validação de host, candidatos, foto inválida, licenças, sem resultado e indisponibilidade.
- Teste HTTP local de tela, health, POST, origem e EAN inválido.
- Regressão da interface em VM JS: importação, reaproveitamento de 14 fotos e consulta de 1 pendência em campanha geral simulada; 9 tentativas de hortifruti com status separados, foto candidata e persistência. Respostas externas simuladas, não comprovação de cobertura.
- Regressão da composição: famílias, grade dinâmica, preços exatos, módulos, descarga de PNG e qualidade.
- Acesso HTTP externo aos catálogos falhou por timeout no ambiente de desenvolvimento. Chromium completo não estava instalado neste executor. É necessário teste real no computador do operador; a presença de endpoint na documentação VTEX não garante que cada loja o exponha.
- O endereço local possui armazenamento diferente do arquivo HTML anterior. O v11 não é sobrescrito; migração de campanhas antigas e banco compartilhado entre lojas são pendências.

## Próximo teste de aceitação
No Windows, extrair ZIP, executar Iniciar.cmd, importar a planilha Feira de teste e medir encontrados/pendentes, qualidade de identidade e latência. Depois importar Geral para testar o cache. Não publicar preços fictícios. EAN continua pendente de confirmação.

Referências: https://developers.vtex.com/docs/api-reference/search-api ; https://commons.wikimedia.org/wiki/Licenses .


## Distribuição e atualizações via Git

O código do v12 passou a ser versionado em `estudio/`. `Iniciar.cmd` abre o serviço local e, na primeira execução, importa os dados do ZIP v12 anterior para `estudio/private/acervo.json`. O diretório privado é ignorado pelo Git. `Atualizar.cmd` usa somente `git pull --ff-only`, sem limpar o acervo. O código atual remonta a interface usando os dados locais. Não alterar o endereço 127.0.0.1:8765 nem a chave de armazenamento; assim as campanhas do v12 são mantidas no mesmo navegador e perfil.

Validação adicional: importação do ZIP original sem sobrescrever o acervo, descarte de caminhos arbitrários do ZIP, testes unitários (10 testes), HTTP local, regressão da interface e da composição após a separação dos ativos. Sem imagens comerciais, fontes binárias, preços, planilhas ou contatos do mercado nesta versão pública do código.
