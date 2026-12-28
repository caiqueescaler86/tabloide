# Contrato do protótipo 0.1

CLI: `python tabloide.py PLANILHA --config CONFIG --output PREVIA.html`.

## Entrada

ODS do esquema histórico: primeira aba, primeira seção com cabeçalhos DE/POR, descrição na coluna B e preços em C/D. A validação lê o bloco até a primeira linha não comercial; 15 é obrigatório. CSV UTF-8 usa description, old_price, promo_price, ean (opcional), com validade explicitada na configuração.

Configuração JSON:
- campaign.name, campaign.validity_year (ODS), campaign.validity (CSV), campaign.visual_status.
- campaign.reference (opcional): file, width, height, header_end_px, footer_start_px; recorte de arte existente.
- campaign.header_file / footer_file (opcional, para fundos artísticos independentes; não misturar com reference).
- campaign.fonts (opcional): regular, bold_italic, italic, headline; arquivos TTF locais licenciados.
- products: dicionário por descrição normalizada, file, display_name opcional, status, origin, source_url, review_note. crop opcional para recorte provisório de referência, com x,y,w,h,width,height.

O protótipo não realiza download, IA, recorte físico, alteração de fotos ou aprovação automática. Os preços vêm da planilha e a auditoria conserva a descrição original. HTML embute imagens locais sem scripts, URLs remotas ou dependências de rede; o relatório JSON indica imagens sem aprovação. Uma arte de referência anterior pode conter elementos cuja origem e direitos não foram verificados; fica explicitamente marcada como prévia.

## Saída

HTML autônomo e SVG editável, 1049 × 1499 px no preview desktop, grade 3 × 5 e auditoria JSON. A impressão/exportação do navegador é uma funcionalidade de revisão, não autorização comercial. Imagens ausentes ou ilustrativas aparecem como pendência. Não há exportação comercial sem a futura etapa de revisão.

## Validação do piloto anterior

8 testes unitários locais passaram; processamento da planilha real em privado confirmou 15/15 itens, descrições e dois preços; 0 EAN detectados, 14 fotos candidatas e um recorte da arte de referência sem origem verificada (todos pendentes de aprovação). PNG de 1049 × 1499 renderizado pelo Inkscape e inspecionado visualmente. O executável Chromium local não estava disponível; HTML foi validado estruturalmente, não renderizado. Esta é uma prévia, não um lote comercial aprovado.
