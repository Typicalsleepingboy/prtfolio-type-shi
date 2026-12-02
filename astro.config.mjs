import { defineConfig } from 'astro/config';
import node from '@astrojs/node';
import tailwindcss from '@tailwindcss/vite';
import icon from 'astro-icon';

export default defineConfig({
  site: 'https://nightshifguy.my.id',
  output: 'static',
  adapter: node({
    mode: 'standalone',
  }),
  security: {
    checkOrigin: true,
    allowedDomains: [
      { hostname: 'nightshifguy.my.id', protocol: 'https' },
      { hostname: 'www.nightshifguy.my.id', protocol: 'https' },
    ],
  },
  integrations: [
    icon({
      include: {
        tabler: ['*'],
        'simple-icons': ['*'],
        flag: ['*'],
      },
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
