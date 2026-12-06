# BloxRadar

Biblioteca de vídeos de Roblox do YouTube, com favoritos, histórico e gerador de prompts para o Picsart AI.
**Sem Google Cloud, sem chave de API, sem cartão e sem custo.**

## Como funciona
1. Cole um link do YouTube (watch, youtu.be, Shorts, embed) no campo do topo, ou toque em **Colar link**.
2. A função `/api/meta` lê só dados públicos: título, canal e miniatura (oEmbed do YouTube) e, quando a página pública permitir, visualizações, data e duração.
3. O que não for encontrado fica como **"não informado"**. Nada é inventado. Toque no vídeo → **Editar dados** para preencher à mão, ou use **Adicionar manualmente**.
4. Com views **e** data informadas, o app calcula views por hora e uma nota de 0 a 100 (85% crescimento + 15% recência). Sem esses dois dados, o vídeo não recebe nota.
5. Em cada vídeo: copiar link (um toque), favoritar, assistir, criar prompt. No Prompt: copiar prompt, copiar link + prompt e abrir o Picsart.

Biblioteca, favoritos e histórico ficam no navegador do aparelho (localStorage). Não sincronizam entre celular e computador.

## Estrutura
- `public/index.html` — interface
- `netlify/functions/api.mts` — leitura de dados públicos (`/api/meta`, `/api/health`)
- `netlify.toml` — configuração
- `test/` — testes da função (`npm test`) e da interface (`python3 test/ui.test.py`, usa Playwright)

## Publicar no Netlify (grátis, não pede cartão no plano gratuito)
A função precisa ser compilada pelo Netlify, então arrastar a pasta não basta. Duas opções:

**A) GitHub (mais simples):** suba esta pasta para um repositório → Netlify → *Add new site → Import an existing project* → escolha o repositório → *Deploy*. Não há variáveis de ambiente para configurar.

**B) CLI:** `npm i -g netlify-cli`, depois `netlify login`, `netlify init` e `netlify deploy --prod`.

Teste: abra `https://SEU-SITE.netlify.app/api/health` (deve mostrar `"needsApiKey":false`) e cole um link.

## Limitações
- O YouTube pode bloquear a leitura da página pública em alguns momentos; nesse caso você ainda recebe título, canal e miniatura (oEmbed) e informa views/data manualmente.
- Vídeos privados ou removidos não retornam dados.
- Picsart não tem integração automática: você cola o prompt lá. Use os vídeos como inspiração e crie cenas originais.
