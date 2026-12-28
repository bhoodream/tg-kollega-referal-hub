/** Trusted origins for SSR behind Coolify/Traefik (Astro 6 + @astrojs/node). */
export const astroAllowedDomains = [
  { hostname: 'tr.bhoodream.ru', protocol: 'https' },
  { hostname: 'localhost', protocol: 'http', port: '4324' },
  { hostname: '127.0.0.1', protocol: 'http', port: '4324' },
]
