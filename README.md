# Tabloide Ikeda — protótipo de estúdio de ofertas

MVP local e simples para criar encartes comerciais usando direção artística por IA e composição determinística. Não é SaaS.

## Versão v17 — piloto web com GitHub Pages + Supabase

A v17 adiciona banco compartilhado, autenticação, acervo privado e trilha de auditoria, mantendo o Estúdio local como origem de migração e alternativa. A interface web não publica dados de campanha no GitHub. Veja [CLOUD_V17.md](CLOUD_V17.md) para instalação, importação e limitações do piloto.

## Versão local — Estúdio (Windows)

O código atualizado agora está em `estudio/`. O protótipo local importa ODS/CSV, reaproveita fotos, tenta busca web gratuita, compara candidatas opcionalmente com IA de visão e gera prévias de arte e simula o histórico de promoções.

```powershell
cd $HOME
git clone https://github.com/caiqueescaler86/tabloide.git
cd tabloide
.\Iniciar.cmd
```

Na primeira execução, o Estúdio usa o ZIP privado `Ikeda_Estudio_Mockup_v12.zip` já baixado do chat (procura na pasta Downloads ou permite selecionar o arquivo). O acervo comercial fica em `estudio/private/`, ignorado pelo Git. O projeto abre no endereço local `http://127.0.0.1:8765/`.

Após as próximas alterações, feche o Estúdio e execute `Atualizar.cmd` (ou `git pull --ff-only` e `Iniciar.cmd`). As campanhas salvas no mesmo perfil do navegador e endereço local permanecem no armazenamento do navegador; não há SQLite nem banco compartilhado de produção nesta versão. A busca real nos catálogos e as chamadas ao modelo ainda precisam ser medidas no ambiente do operador.

No menu lateral, logo abaixo de Campanhas, use Configurar IA para inserir uma chave Gemini 3.1 Flash-Lite de projeto Free Tier sem faturamento. Seleção de até três fotos públicas por produto, uma chamada e limite local de 20 tentativas/24h. O acervo v12 permanece válido. A v16 integra prompts de seleção por categoria, notas ponderadas configuráveis, recorte conservador sem IA e armazenamento local das versões original e tratada em `estudio/private/photos/`. Em Produtos, Reavaliar fotos com IA busca alternativas às candidatas anteriores sem nova importação. Nenhuma chamada é feita sem a configuração da chave. A v15 confirma a gravação local e inclui Testar conexão (consulta de metadados, sem geração nem consumo do contador de análises).

[Curadoria visual de fotos v16](docs/PHOTO_CURATION_V16.md) · [Configuração de IA v15](docs/VISION_CONFIG_V15.md) · [Ajustes v14](docs/MOCKUP_V14_REFINEMENT.md) · [Instalação e operação detalhadas](estudio/README.md) · [Busca de imagens v12](docs/WEB_IMAGE_SEARCH_V12.md) · [Seleção visual v13](docs/IMAGE_VISION_V13.md)

## Requisitos do mockup (atualizados em 29/12/2026)

- Loja geral: 15 produtos (5 colunas × 3 linhas). Feira, Saudável e Churrasco: referências de 9 produtos (3 colunas × 3 linhas). O mockup também aceita 12 produtos para teste (4 colunas × 3 linhas); periodicidade da loja geral e formatos adicionais ainda a confirmar.
- Planilha de ofertas como fonte de verdade comercial.
- Arte temática criada por IA, com acabamento profissional e identidade visual consistente.
- Pesquisa de imagens primeiro por software sem LLM; se não localizar uma imagem confiável, informar a falha e solicitar/acionar fallback de IA com orçamento autorizado.
- Fotos oficiais/autorizadas têm prioridade. Imagens sintetizadas são excepcionais, precisam ser identificadas na revisão e aprovadas antes da publicação.
- Mesma linguagem visual nas imagens: escala, recorte, enquadramento e fundos coerentes, sem adulterar embalagens, preços ou descrições.

## Protótipo legado 0.1

Python 3.10+; nenhuma dependência externa para gerar HTML. O arquivo final é autônomo, abre offline no Chrome/Edge e pode ser impresso. ODS (estrutura histórica de oferta) e CSV UTF-8 com cabeçalhos `description,old_price,promo_price,ean`; EAN opcional.
A arte temática entra como arquivo raster separado ou como referência já existente com cabeçalho/rodapé isolados. O protótipo não gera uma nova arte por IA, não busca imagens na internet e não publica material. A aprovação é registrada em relatório JSON; o HTML permanece marcado como prévia mesmo quando todos os itens estejam aprovados.

### Executar demo sintética (nenhum dado comercial real)

```powershell
python tabloide.py examples/demo.csv --config examples/demo.json --output output/demo.html
python -m unittest discover -s tests -v
```

### Executar com arquivos do supermercado (privados)

```powershell
python tabloide.py private/planilha.ods --config private/campanha.json --output output/previa.html
```

O relatório `previa.audit.json` e a versão SVG editável `previa.svg` acompanham a composição. Para renderizar a prévia SVG em PNG, opcionalmente use Inkscape (instale as fontes licenciadas da campanha, se necessário):

```powershell
inkscape output/previa.svg --export-type=png --export-filename=output/previa.png --export-width=1049
```

A opção SVG foi renderizada e examinada no piloto real; o HTML foi gerado e validado estruturalmente, mas não houve navegador Chromium local funcional neste ambiente para comparação visual; o SVG é a referência de renderização desta entrega. Para exportação SVG com Inkscape, use PNG/JPEG nos ativos (WebP pode não ser suportado).

 Os arquivos de entrada reais e fotos ficam localmente, não neste GitHub público. Para a ODS histórica, informe no JSON o ano de validade; a planilha traz dia/mês. Não suponha que o ano artístico seja o ano da oferta.

## Documentação

- [Requisitos](docs/REQUIREMENTS.md)
- [Gestão de promoções: aprovação, rastreabilidade e busca web](docs/APPROVAL_AND_SEARCH.md)
- [Arquitetura e fluxo](docs/ARCHITECTURE.md)
- [Direção artística e padrões de imagem](docs/DESIGN_GUIDELINES.md)
- [Roadmap e testes](docs/ROADMAP.md)
- [Pendências comerciais](docs/OPEN_QUESTIONS.md)
- [Auditoria de referências open source](docs/OPEN_SOURCE_REVIEW.md)
- [Contrato do protótipo](docs/PROTOTYPE.md)

Sem serviços pagos ou GitHub Actions. A busca web e a seleção visual Gemini Free Tier estão em teste no v16; nenhuma API paga foi contratada. A geração de arte por IA continua pendente de integração real.
