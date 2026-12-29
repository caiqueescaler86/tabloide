# Arquitetura

Princípios: modularidade simples, portas/adaptadores substituíveis, dados e preços determinísticos, falhas explícitas, mínimo de tokens e custo, funcionamento local. SQLite passa a ser necessário para o protótipo de gestão e rastreabilidade; JSON/arquivos permanecem válidos para o compositor original. Ver [gestão de promoções e busca web](APPROVAL_AND_SEARCH.md).

```mermaid
flowchart TD
    A[ODS ou CSV] --> B[Importação e validação dos 15 itens]
    B --> C[Cache por EAN ou chave comercial]
    C --> D[Busca programática autorizada]
    D --> E{Correspondência confiável?}
    E -->|Sim| H[Normalização visual]
    E -->|Não| F[Informar falha e motivos]
    F --> G[Fallback de IA autorizado]
    G --> H
    I[Referências visuais aprovadas] --> J[Gerador de arte temática IA]
    J --> K[Revisão de tema e identidade]
    K --> L[Compositor fixo 3 x 5]
    H --> L
    L --> M[Auditoria e revisão de cada item]
    M --> N{Tudo aprovado?}
    N -->|Sim| O[Exportação comercial PNG/PDF]
    N -->|Não| P[Prévia bloqueada + correção]
```

## Limites de responsabilidade

| Módulo | Entrada | Saída |
|---|---|---|
| Importador | planilha, mapeamento explícito | campanha + 15 produtos, valores em centavos e EAN opcional |
| Catálogo | identificador ou descrição completa | candidatas, status, origem e reutilização |
| Pesquisa | item não localizado | evidência e ranking determinístico ou aviso de falha |
| Fallback | lista de falhas e orçamento | candidatos e proveniência, nunca aprovação automática |
| Direção artística | briefing, referências e zonas reservadas | raster de tema + metadados de aprovação |
| Normalização | foto e metadados | imagem preparada sem alterar produto |
| Compositor | tema, produtos e imagens | HTML autônomo, auditoria de 15 itens |
| Revisão e exportação | auditoria e prévia | aprovação/manual; exportação bloqueada se houver pendências |

No protótipo, o importador e o compositor trabalham offline (Python stdlib/HTML/CSS). A porta de arte aceita cabeçalho separado ou referência existente; nesta fase o cabeçalho e rodapé de arte previamente aprovada visualmente são isolados, e a grade de produtos é reconstruída da planilha. A aprovação da arte é independente da validação das fotos.

## Segurança e custos

- Sem enviar dados confidenciais a IA sem autorização; sem chaves de API em código, localStorage ou Git.
- Cache positivo/negativo e deduplicação por campanha; políticas de máximo de tentativas; rate limits; não acessar sites que sinalizem risco.
- Futuro downloader: HTTPS, domínios/fontes autorizados, limites de tamanho/tempo, validar MIME e bytes, evitar SSRF, registrar URL e direitos. Nunca executar arquivos de terceiros.
- Nunca permitir que IA decida preço, validade ou SKU, nem que uma foto gerada seja apresentada como oficial.
- Projeto público: planilhas, marcas, imagens candidatas e saídas comerciais reais ficam em diretório privado, ignorado pelo Git.
- Testar localmente. Nenhum GitHub Actions direta/indiretamente e nenhum recurso pago sem autorização.
