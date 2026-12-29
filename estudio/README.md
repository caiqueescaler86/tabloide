# Estúdio Ikeda — v12 (Git)

O protótipo roda no Windows, localmente, com Python 3 e Git. Não requer bibliotecas Python adicionais, chave de API nem administrador.

## Instalação inicial

```powershell
cd $HOME
git clone https://github.com/caiqueescaler86/tabloide.git
cd tabloide
.\Iniciar.cmd
```

Na primeira execução, o programa procura o arquivo privado `Ikeda_Estudio_Mockup_v12.zip` na pasta Downloads ou na raiz do projeto. Caso não encontre, abre uma seleção de arquivo. Escolha o ZIP que foi entregue no chat (ou o index.html original dele). Não basta baixar o ZIP público do GitHub: ele não contém o acervo comercial.

O programa lê apenas os dados do acervo original, não executa o JavaScript antigo nem extrai arquivos arbitrários. Extrai as artes, fotos, fontes, prompts e a campanha de referência para `estudio/private/acervo.json`, ignorado pelo Git. O HTML é montado em memória a partir do código atual e do acervo local, mantendo a identidade visual do v12. Nenhum dado comercial ou arquivo de referência precisa ser publicado no GitHub.

O navegador abre em `http://127.0.0.1:8765/`. Deixe o terminal aberto. As campanhas, aprovações simuladas, catálogo e prompts alterados continuam no armazenamento do navegador; use o mesmo navegador/perfil e endereço a cada atualização. Se usava o v12 via servidor nesse endereço, os dados existentes são reutilizados. Dados do v11 aberto como arquivo HTML não são migrados automaticamente.

## Atualizar

Feche o servidor anterior (Ctrl+C no terminal) e execute `Atualizar.cmd` na raiz do repositório. O script executa `git pull --ff-only` e abre o Estúdio somente após sucesso. Não força a substituição de alterações nem limpa a pasta privada. Caso prefira:

```powershell
git pull --ff-only
.\Iniciar.cmd
```

Ao importar uma planilha, a busca gratuita tenta o catálogo local, consulta catálogos públicos para fotos pendentes e exibe candidatas a conferir. A busca real continua sujeita à disponibilidade dessas fontes; foi testada com retornos simulados no ambiente de desenvolvimento. Não há publicação automática, IA paga ou banco compartilhado de produção.

## Para desenvolvimento

- `app.js` — ações da interface e composição do tabloide.
- `index.template.html` — estrutura e estilo, sem ativos privados.
- `acervo.py` — configuração e montagem segura de dados locais.
- `server.py` — serviço loopback e busca de fotos.
- `private/` — dados locais, nunca versionar.

Testar localmente:

```powershell
cd estudio
python -m unittest -v test_search test_acervo
```

Documentação: [busca de fotos v12](../docs/WEB_IMAGE_SEARCH_V12.md).
