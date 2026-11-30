// src/lib/social-config.ts

/**
 * Setting social media links and site information
 * Centralized for easy maintenance
 */

export const socialLinks = {
  email: 'armelyara@thedayinfo.com',
  twitter: 'https://x.com/the_day_info',
  facebook: 'https://www.facebook.com/thedayinfo/',
  linkedin: 'https://www.linkedin.com/company/thedayinfo',
  github: 'https://github.com/armelyara',
} as const;

export const siteInfo = {
  name: 'The Day Info',
  author: 'Armel Yara',
  description: "Blog d'actualités et de réflexions sur la technologie et l'innovation",
  foundedYear: 2018,
} as const;

export const legalLinks = {
  mentionsLegales: '/mentions-legales',
  politiqueConfidentialite: '/politique-confidentialite',
  contact: '/contact',
} as const;