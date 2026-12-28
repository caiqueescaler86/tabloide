# Referências de engenharia (auditoria estática anterior)

Não incorporamos código de terceiros automaticamente.

| Projeto | Aprendizado e decisão |
|---|---|
| supermercado-baratao/sb-instagram | MIT; catálogo EAN local, SQLite, padronização e Chromium. Ausência de login e imagem Docker pesada. Aviso do navegador não esclarecido: não visitar URL alertada, não executar container de terceiros. |
| vals5/folletos_auto | Referência conceitual de grade e exportação; não identificada licença explícita, portanto não copiar código. |
| EC-Designer | MIT; referência de estratégia criativa, descontinuado e dependente de API Gemini; não adotar como base. |
| EventReady | Dependência Next.js vulnerável na versão auditada, upload pouco validado e API fal.ai; não executar. |
| Creative Pipeline AI | Riscos nas credenciais no navegador e requisições externas; não executar. |
| Canva Flyer Automation | Credenciais expostas em arquivo público na auditoria; não testar, não reutilizar; depende de plano Canva elegível. |
| Mega Flyer Generator | Referência de layout, depende de InDesign e licença não clara. |
| AI-Powered-Marketing-Brochure-Generator | Texto local e HTML/PDF de brochura, não resolve geração artística. |

Candidatos futuros: ComfyUI como motor opcional separado (verificar licença do modelo/checkpoint e hardware), rembg para normalização local (verificar licença do modelo), Open Food Facts para busca por EAN autorizada (dados comunitários, cobertura parcial, imagens sob licença própria). Não usar serviços pagos sem aprovação.

Auditoria anterior foi leitura seletiva de documentação e código, não pentest; não comprovou ausência de malware ou conformidade de todas as dependências. O alerta do navegador não foi investigado sem URL exata.
