# Tabloide Ikeda — protótipo de estúdio de ofertas

MVP local e simples para criar encartes comerciais usando direção artística por IA e composição determinística. Não é SaaS.

## Requisitos confirmados (28/12/2026)

- Sempre 15 produtos: 3 linhas × 5 colunas. Esta regra substitui a proposta anterior de 3/4/5 colunas dinâmicas.
- Planilha de ofertas como fonte de verdade comercial.
- Arte temática criada por IA, com acabamento profissional e identidade visual consistente.
- Pesquisa de imagens primeiro por software sem LLM; se não localizar uma imagem confiável, informar a falha e solicitar/acionar fallback de IA com orçamento autorizado.
- Fotos oficiais/autorizadas têm prioridade. Imagens sintetizadas são excepcionais, precisam ser identificadas na revisão e aprovadas antes da publicação.
- Mesma linguagem visual nas imagens: escala, recorte, enquadramento e fundos coerentes, sem adulterar embalagens, preços ou descrições.

## Protótipo 0.1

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

Sem serviços pagos ou GitHub Actions. A etapa de pesquisa de produto/IA será desenvolvida após validar o fluxo e a qualidade.
