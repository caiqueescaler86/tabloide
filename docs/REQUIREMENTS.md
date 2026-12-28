# Requisitos funcionais

## Confirmados

| ID | Requisito | Aceitação |
|---|---|---|
| R01 | Importar a planilha do mercado | Extrair exatamente os 15 produtos da seção selecionada; preservar ordem, descrição original, preço anterior, preço promocional e validade. Erro bloqueia composição se linhas estiverem incompletas. |
| R02 | Grade fixa | Três linhas, cinco colunas; 15 produtos por tabloide. Não truncar nem inventar registros para completar. |
| R03 | Arte temática IA | Criar uma arte sofisticada, sem aparência artificial genérica, com título trabalhado/3D quando apropriado. A identidade visual aprovada é referência. |
| R04 | Arte separada do conteúdo | A IA atua no fundo/título/elementos decorativos; o compositor coloca texto comercial, preços, logotipo oficial e validade de forma determinística. |
| R05 | Busca de imagens econômica | Consultar cache e catálogo local primeiro, depois fontes autorizadas de forma programática (zero tokens LLM). |
| R06 | Fallback | Se a busca por software falhar ou tiver baixa confiança, listar os itens e motivos; somente então usar IA autorizada. Controlar orçamento, tentativas e chamadas. |
| R07 | Proveniência | Registrar origem, URL ou identificador de arquivo, GTIN/EAN quando existir, descrição/variante/peso, direitos de uso, status e evidência da validação. Imagem produzida por IA precisa ser identificada explicitamente; não passar por fotografia oficial. |
| R08 | Consistência das fotos | Normalizar enquadramento, fundo, escala óptica, iluminação e margem; nunca alterar silenciosamente rótulo, peso, marca, variante ou características do produto. |
| R09 | Revisão | Mostrar imagem e descrição para aprovação; bloquear exportação comercial se algum item/preço/validade estiver em dúvida ou o tema não estiver aprovado. |
| R10 | Exportação | PNG/PDF e formatos sociais, preservando conteúdo/qualidade; formato final a validar com o mercado. |
| R11 | Interface simples | Importar, escolher tema/referência, acompanhar pendências, revisar e exportar. |
| R12 | Reutilização | Cache e catálogo de produtos aprovados com histórico e deduplicação. |

## Pendente

- EAN em ERP/planilha: não obrigatório para o protótipo. Quando presente, tratar como texto e validar dígito verificador; código interno mantém outra semântica.
- Referências oficiais a serem enviadas; as artes anteriormente geradas já demonstram o nível visual possível, mas não são o conjunto definitivo de referência.
- Provedor/modelo de geração de imagem e forma de integração gratuita/autorizada.
- Responsável pelo processo de aprovação, identidade visual e direitos de fotos.
- Layout definitivo por canal, resolução de impressão, validade, formatos de planilha e múltiplas páginas/campanhas.

## Não objetivos iniciais

SaaS, multiempresa, banco vetorial, microsserviços, publicação automática, cobrança, integrações pagas, alterações no ERP e CI em nuvem.
