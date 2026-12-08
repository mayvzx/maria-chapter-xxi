# Maria — Chapter XXI

Site estático (HTML, CSS e JavaScript). Não tem instalação nem build.

## Rodar no computador

    python3 -m http.server 8000     # ou: npx serve .

Abra http://localhost:8000. Abrir o index.html com dois cliques não funciona:
o navegador bloqueia a leitura do galeria.json fora de um servidor.

## Publicar

Publicado no Vercel a partir deste repositório (sem build: Framework "Other").
Cloudflare Pages, GitHub Pages, Vercel). Use HTTPS: o compartilhar e o copiar
do iPhone dependem disso.

Depois de publicar, troque no index.html o valor de `og:image` pelo endereço
completo (https://seu-site/capa/link.jpg) para a miniatura do link aparecer.

## Estrutura

    conteudo.js    textos e carta (edite aqui)
    galeria.json   catálogo das peças
    imagens/       prévias de frente e costas
    capa/          recorte da capa (JUCCY rosa antigo) e imagem do link
    fontes/        Bodoni Moda e Inter (licenças incluídas)
    index.html, styles.css, app.js
