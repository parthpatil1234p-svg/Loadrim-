import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Loadrim — Hard Capacity Gate & Burnout Guardrail',
    short_name: 'Loadrim',
    description:
      'Daily capacity guardrail that blocks over-stacking, forces explicit task trade-offs, and calibrates time estimates.',
    start_url: '/',
    display: 'standalone',
    background_color: '#070b14',
    theme_color: '#06b6d4',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
      },
    ],
  };
}
