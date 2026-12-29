# Roadmap

| Marco | Entrega | Estado |
|---|---|---|
| M0 | Requisitos, referências provisórias, pendências, arquitetura e Git | Documentado |
| M1 | Protótipo de composição com ODS real, grade 3×5, arte de referência isolada, revisão/auditoria | Implementado como prévia local; sem geração automática |
| M2 | Motor temático: adapter substituível, briefing estruturado, referência e aprovação; testar pelo menos três temas | A fazer |
| M3 | Catálogo, busca programática sem LLM, fallback de IA após falha informada, registro de direitos, padronização | A fazer; EAN a confirmar |
| M4 | Interface simples, aprovação versionada, ocorrências e histórico em banco; exportação PNG/PDF e formatos sociais | Protótipo privado de aprovação e SQLite; exportação a fazer |
| M5 | Piloto real com operador, validação de qualidade, custo e tempo | A fazer |

## Testes

- Exigir 15 itens e nenhuma linha truncada; usar os dados comerciais da planilha sem inferência.
- Verificar formatação monetária brasileira em centavos; título/validade independentes.
- Exigir EAN válido somente quando fornecido; os itens sem EAN não são descartados.
- Verificar que todos os itens pendentes são relatados, imagens geradas são sinalizadas e nenhum material vira publicação automática.
- Testar grade sem sobreposição e com títulos e preços legíveis.
- Medir resolução de imagens, acurácia de matching e tokens/gasto em M2/M3.
- Validar visualmente PNG/PDF contra as artes aprovadas, testar no hardware do mercado. Sem GitHub Actions.

Antes de escolher o motor de geração de imagem, provar que a mesma qualidade artística se mantém em outras campanhas com orçamento aceitável.
