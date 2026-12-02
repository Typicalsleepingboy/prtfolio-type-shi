export interface TechCatalogItem {
  slug: string;
  label: string;
  icon: string;
  iconImage?: string;
}

export const TECH_CATALOG: TechCatalogItem[] = [
  { slug: 'react', label: 'React', icon: 'simple-icons:react' },
  { slug: 'nextdotjs', label: 'Next.js', icon: 'simple-icons:nextdotjs' },
  { slug: 'vuedotjs', label: 'Vue.js', icon: 'simple-icons:vuedotjs' },
  { slug: 'nuxt', label: 'Nuxt 3', icon: 'simple-icons:nuxt' },
  { slug: 'astro', label: 'Astro', icon: 'simple-icons:astro' },
  { slug: 'typescript', label: 'TypeScript', icon: 'simple-icons:typescript' },
  { slug: 'javascript', label: 'JavaScript', icon: 'simple-icons:javascript' },
  { slug: 'tailwindcss', label: 'Tailwind CSS', icon: 'simple-icons:tailwindcss' },
  { slug: 'nodedotjs', label: 'Node.js', icon: 'simple-icons:nodedotjs' },
  { slug: 'flutter', label: 'Flutter', icon: 'simple-icons:flutter' },
  { slug: 'go', label: 'Go', icon: 'simple-icons:go' },
  { slug: 'rust', label: 'Rust', icon: 'simple-icons:rust' },
  { slug: 'python', label: 'Python', icon: 'simple-icons:python' },
  { slug: 'laravel', label: 'Laravel', icon: 'simple-icons:laravel' },
  { slug: 'php', label: 'PHP', icon: 'simple-icons:php' },
  { slug: 'postgresql', label: 'PostgreSQL', icon: 'simple-icons:postgresql' },
  { slug: 'prisma', label: 'Prisma', icon: 'simple-icons:prisma' },
  { slug: 'mongodb', label: 'MongoDB', icon: 'simple-icons:mongodb' },
  { slug: 'redis', label: 'Redis', icon: 'simple-icons:redis', iconImage: '/images/icon-redis.png' },
  { slug: 'supabase', label: 'Supabase', icon: 'simple-icons:supabase' },
  { slug: 'firebase', label: 'Firebase', icon: 'simple-icons:firebase' },
  { slug: 'graphql', label: 'GraphQL', icon: 'simple-icons:graphql' },
  { slug: 'docker', label: 'Docker', icon: 'simple-icons:docker' },
  { slug: 'linux', label: 'Linux', icon: 'simple-icons:linux' },
  { slug: 'nginx', label: 'Nginx', icon: 'simple-icons:nginx' },
  { slug: 'cloudflare', label: 'Cloudflare', icon: 'simple-icons:cloudflare' },
  { slug: 'vercel', label: 'Vercel', icon: 'simple-icons:vercel' },
  { slug: 'figma', label: 'Figma', icon: 'simple-icons:figma' },
  { slug: 'stripe', label: 'Stripe', icon: 'simple-icons:stripe' },
];

const TECH_MAP = new Map<string, TechCatalogItem>(
  TECH_CATALOG.map((item) => [item.slug, item])
);

export function resolveTechItem(slugOrName: string): TechCatalogItem {
  const normalized = slugOrName.trim().toLowerCase();
  const known = TECH_MAP.get(normalized);
  if (known) return known;
  return {
    slug: normalized,
    label: slugOrName.trim(),
    icon: 'tabler:code',
  };
}
