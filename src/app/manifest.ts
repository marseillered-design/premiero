import type { MetadataRoute } from 'next';

// Значок и название сайта для поисковиков, браузеров и ярлыка на экране телефона
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Premiero',
    short_name: 'Premiero',
    description: 'Release calendar: movies, series and games',
    start_url: '/',
    display: 'browser',
    background_color: '#FFF6EA',
    theme_color: '#2A1116',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' },
    ],
  };
}
