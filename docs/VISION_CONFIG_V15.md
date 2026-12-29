# v15 — confirmação de gravação da chave e teste de conexão

O operador mostrou que, após reabrir Configurar IA, a interface anterior ainda exibia “IA não configurada”. O campo de senha vazio é intencional e não prova perda da chave. A captura não permite confirmar a causa: falha de gravação, consulta local malsucedida, chave não salva, versão antiga ou outra instalação do projeto.

## Mudanças

- A gravação confirma, por leitura do próprio arquivo, que a chave persistiu antes de informar sucesso. Mantém a janela aberta. Erros são visíveis e não apagam o texto digitado enquanto o operador permanece na janela.
- O estado inicial é “Consultando configuração da IA…”, não “IA não configurada”. Falhas na consulta local ou resposta de servidor antigo têm mensagem específica. Reabrir mostra chave registrada, data da gravação, confirmação Free Tier e último teste, sem recuperar a senha ao navegador.
- Chaves da API são opacas; aceita-se texto ASCII imprimível sem espaços, de 20 a 1024 caracteres, sem assumir o formato legado. Isso valida apenas formato seguro para o cabeçalho, não validade perante o Google.
- “Testar conexão” usa o endpoint oficial GET /v1beta/models/{model} com a chave salva no cabeçalho HTTPS. Só lê metadados e verifica o modelo e suporte a generateContent. Não usa geração, imagens, descrições/EAN, tokens de geração ou contador local das 20 análises. Comprovada apenas disponibilidade de metadados e aceitação da credencial, não acesso efetivo à geração, faturamento ou franquia.
- Resultado do teste persiste no arquivo local associado à chave/modelo. Em caso de recusa ou falha, a chave continua salva, mas as análises automáticas aguardam nova verificação ou substituição da chave. O teste não zera a contagem de uso nem remove pausas de segurança. Sem teste, a configuração válida mantém o comportamento opcional anterior.
- A API local tem validação de origem e cabeçalho, não retorna a chave, e o novo endpoint de teste não registra resposta/credencial do provedor. A chave permanece no arquivo privado do computador, não criptografado; nunca compartilhar ou versionar esse arquivo.
- Preserva dados do navegador, acervo v12 e configuração existente de v13/v14, inclusive chaves sem data de gravação. Não há migração de banco de dados.

## Testes locais

24 testes Python, incluindo persistência e leitura após reabertura, chave longa, estado de uso corrompido, rejeição de chave, teste apenas GET, ausência de consumo de análises, reinício lógico, endpoints HTTP locais e ausência de segredo no status. Regressão Node independente da interface: salva e mantém janela aberta, estado reaparece, erro não limpa a chave, falha de leitura explicitada, nenhum teste automático, conexão verificada persiste. Os 48 cenários de alinhamento anteriores continuam passando.

Nenhuma chave real usada nem consulta real ao Google executada. O operador precisa confirmar a conexão com sua própria chave no aplicativo. Sem GitHub Actions.

Referência oficial: https://ai.google.dev/api/models (metadados de modelo) e https://ai.google.dev/gemini-api/docs/api-key (chaves).
