# Estúdio Ikeda — v16 (Git)

O protótipo roda no Windows localmente com Python 3 e Git. Não requer bibliotecas Python adicionais nem administrador. A seleção visual é opcional e usa uma chave de projeto Free Tier do usuário.

## Instalação inicial

```powershell
cd $HOME
git clone https://github.com/caiqueescaler86/tabloide.git
cd tabloide
.\Iniciar.cmd
```

Na primeira execução, o programa procura o arquivo privado `Ikeda_Estudio_Mockup_v12.zip` na pasta Downloads ou na raiz do projeto. Caso não encontre, abre uma seleção de arquivo. Escolha o ZIP entregue no chat (também aceita `Ikeda_Acervo_v12.zip` ou seu index.html original). Não basta baixar o ZIP público do GitHub: ele não contém o acervo comercial.

O programa lê apenas os dados do acervo original, não executa o JavaScript antigo nem extrai arquivos arbitrários. Extrai artes, fotos, fontes, prompts e a campanha de referência para `estudio/private/acervo.json`, ignorado pelo Git. O HTML é montado em memória a partir do código atual e do acervo local.

O navegador abre em `http://127.0.0.1:8765/`. Deixe o terminal aberto. Use o mesmo navegador/perfil e endereço a cada atualização para preservar campanhas, catálogo e biblioteca de prompts. O v16 reutiliza o acervo e as campanhas salvas no v12 nesse endereço. Dados de v11 abertos como arquivo HTML não migram automaticamente.

## Atualizar

Feche o servidor anterior (Ctrl+C no terminal) e execute `Atualizar.cmd` na raiz do repositório. O script faz `git pull --ff-only` e abre o Estúdio somente após sucesso. Não força substituição de alterações nem limpa a pasta privada. Alternativamente:

```powershell
git pull --ff-only
.\Iniciar.cmd
```

## Configurar seleção visual por IA (opcional)

1. Abra [Google AI Studio — API Keys](https://aistudio.google.com/apikey).
2. Crie uma chave de um projeto Gemini Developer API Free Tier, sem faturamento habilitado. Não use projeto pago: a aplicação não consegue verificar o plano da chave automaticamente.
3. No Estúdio, clique em Configurar IA no menu lateral, logo abaixo de Campanhas. Também disponível em Produtos. Cole a chave, confirme Free Tier e salve. A janela permanece aberta e informa “Chave salva” somente após conferir a gravação em disco. Quando reabrir, o campo de senha fica vazio, mas o estado, a data da gravação e o resultado do último teste aparecem. A chave é armazenada somente no arquivo local `estudio/private/vision.json` (não é enviada ao GitHub nem guardada no navegador). Clique em Testar conexão para verificar o acesso ao modelo por consulta de metadados; não há envio de fotos, chamadas de geração ou consumo da franquia de análises. O teste não verifica faturamento nem garante que a geração esteja disponível.
4. Importe uma planilha com produtos novos. Para candidatas antigas ainda não conferidas, use Produtos → Reavaliar fotos com IA (não é necessário importar a planilha novamente).
5. Confira a foto selecionada, nota e justificativa; somente a conferência humana autoriza o uso.

O Gemini 3.1 Flash-Lite compara até três imagens distintas em uma chamada por produto pendente. A seleção prioriza identidade e depois qualidade visual; candidatos incompatíveis/incertos são rejeitados. Não usa geração de imagem ou ferramentas de pesquisa pagas. Salvar a chave não chama o Google. Testar conexão é uma ação explícita, que consulta apenas os metadados do modelo. Limite local: 20 tentativas/24 horas, intervalo mínimo de seis segundos; pausa de 24h se a API retornar 429. Se não houver candidatos, não há chamada. Se a IA falhar, uma foto da fonte só entra como candidata sem análise e exige conferência. A foto atual não é substituída em uma reavaliação mal-sucedida. Se a IA rejeitar todas as alternativas, a foto anterior permanece disponível para inspeção, mas fica fora da prévia e exige substituição ou nova avaliação.

Somente descrição/EAN, imagens/títulos públicos de candidatos e o prompt de seleção escolhido são enviados ao modelo; não enviamos planilha completa, valores de promoção, loja, operador nem acervo previamente aprovado. O Free Tier pode usar o conteúdo enviado para melhorar os serviços do provedor. Desativar IA remove a chave local sem zerar o controle de uso.

A busca real na internet e a chamada ao Gemini ainda precisam ser testadas pelo operador com chave válida. Os testes automatizados usam respostas simuladas. Não há exportação comercial automática nem SQL/SQLite. Campanhas, catálogo, histórico e biblioteca ficam no localStorage do navegador; acervo, chave e contador são arquivos locais. O armazenamento do navegador não é banco compartilhado nem backup. Antes da produção, migrar dados e rastreabilidade a um banco persistente (SQLite para uso em uma máquina; serviço compartilhado para duas lojas em máquinas distintas).

## Padrão comercial das fotos (v16)

Em Produtos → Padrão das fotos, escolha seleção automática por categoria (Hortifruti, Açougue ou Industrializados), um modelo da biblioteca, nota mínima (85 por padrão), pesos que somam 100% e remoção local de fundo. Os modelos de **Seleção automática de fotos** da Biblioteca de prompts agora são efetivamente enviados ao Gemini quando houver análise; os modelos de busca manual continuam separados. O Gemini devolve notas por critério e identidade/bloqueio; o código calcula a nota ponderada e aplica a nota mínima. Nenhum prompt sobrescreve os critérios obrigatórios de identidade.

- Reavaliar fotos com IA considera fotos candidatas não conferidas, inclusive as selecionadas sob um padrão anterior. Produtos conferidos permanecem intactos.
- Tratar fotos sem IA arquiva e padroniza as candidatas existentes, sem buscar alternativas nem consumir tokens. Novas candidatas e fotos manuais recebidas também passam pelo tratamento.
- O recorte é conservador, via Canvas: somente fundo branco homogêneo conectado às bordas, com silhueta definida. Preserva transparência preexistente; fundos complexos ou produtos de contorno ambíguo permanecem intactos. A versão tratada é PNG, sem esticar, sintetizar ou recolorir o produto.
- Ao ampliar a foto, compare original e tratada; use a outra versão quando necessário, com nova conferência. Para uma imagem legada, o original disponível é a cópia anteriormente cadastrada, não necessariamente o arquivo original do fabricante.
- Arquivos são armazenados por hash em `estudio/private/photos/`, fora do Git; o navegador guarda referências aos arquivos. Faça backup dessa pasta junto com o restante do acervo e os dados do navegador. O limite local de 1 GB não apaga arquivos anteriores.
- A busca atual segue limitada aos catálogos públicos integrados e ao Commons para hortifruti mapeado; não é um buscador web universal nem valida automaticamente autorização comercial. Confirme sempre a embalagem, variante e uso.

## Para desenvolvimento

- `app.js` — interface e composição do tabloide.
- `index.template.html` — estrutura e estilo, sem ativos privados.
- `acervo.py` — configuração e montagem de dados locais.
- `server.py` — serviço loopback e pesquisa de fotos.
- `vision.py` — validação de chave, limites e comparação visual.
- `private/` — acervo, chave e contador local, nunca versionar.

Teste local:

```powershell
cd estudio
python -m unittest -v test_search test_acervo test_vision test_photo_store
```

A centralização de cada linha de preços no render é verificada em 48 combinações sem dependências: `node test_price_layout.cjs`.

Também foi validada a interface de configuração sem rede com `node test_vision_ui.cjs`.

Teste da padronização local: `node test_photo_pipeline.cjs`.

Documentação: [curadoria visual v16](../docs/PHOTO_CURATION_V16.md) · [configuração e teste v15](../docs/VISION_CONFIG_V15.md) · [refinamentos v14](../docs/MOCKUP_V14_REFINEMENT.md) · [busca v12](../docs/WEB_IMAGE_SEARCH_V12.md) · [seleção visual v13](../docs/IMAGE_VISION_V13.md).

## v17 — Exportação da versão local para o Estúdio compartilhado

A versão local permanece disponível e não migra os dados automaticamente. No mesmo navegador e perfil de uso, salve a campanha e clique em **Exportar para nuvem (v17)** na barra lateral. Guarde o JSON de migração em local privado (não enviar ao GitHub). Consulte [CLOUD_V17.md](../CLOUD_V17.md) para implantação e importação autenticada.
