# Site — Dra. Fabiane Leal

Site estático em [Astro](https://astro.build), mobile first, paleta oficial da marca e regras de publicidade médica do CFM (Resolução 2.336/2023).

> Status: **Etapa de aprovação da home.** Só a página inicial está construída. As páginas de procedimento, Resultados, Sobre, Contato e Blog vêm depois da aprovação do layout.

## Rodar localmente

```bash
npm install
npm run dev       # http://localhost:4321
npm run build     # gera a pasta dist/
npm run preview   # serve o build
```

Requer Node 18.20+ (testado com Node 22).

## Onde editar

- `src/data/site.js` — **todos os dados da doutora** (CRM, RQE, endereço, WhatsApp, horários) e a lista de procedimentos. Procure por `[PREENCHER]`.
- `src/pages/index.astro` — home e os casos de antes e depois.
- `src/styles/global.css` — paleta, tipografia e espaçamentos.
- `public/img/` — imagens. Os `.svg` atuais são placeholders identificados.
- `assets/instagram/` — onde colocar o material exportado do Instagram (veja o README da pasta).
- `docs/benchmark.md` — benchmark de sites de referência.

Fotos reais: coloque em `src/assets/` e use o componente `<Image>` do Astro, que gera WebP e lazy loading automaticamente.

## Publicar

**Vercel:** importe o repositório em vercel.com → framework "Astro" (detectado) → Deploy.
**Netlify:** "Add new site" → importe o repositório → build `npm run build`, pasta `dist` → Deploy.

Antes de publicar, troque `site` em `astro.config.mjs` pelo domínio definitivo (usado no sitemap, canonical e Open Graph).
