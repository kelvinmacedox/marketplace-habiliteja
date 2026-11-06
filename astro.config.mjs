import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// [PREENCHER] trocar pelo domínio definitivo antes de publicar
export default defineConfig({
  site: 'https://www.drafabianeleal.com.br',
  integrations: [sitemap()],
});
