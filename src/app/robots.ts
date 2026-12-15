import type { MetadataRoute } from 'next';

/* The app screens hold nothing but this browser's own data, so only the
   public pages are offered to crawlers. No sitemap is claimed: exercise
   pages are client-rendered. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: ['/', '/demo', '/privacy', '/terms', '/credits', '/exercises'],
      disallow: ['/today', '/plans', '/meals', '/progress', '/calendar', '/workouts', '/settings', '/onboarding', '/sign-in'],
    },
  };
}
