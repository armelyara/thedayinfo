// Creative Commons license applied to all Réflexion PDFs and their public pages.
export const REFLEXION_LICENSE = {
  code: 'CC BY-NC-ND 4.0',
  nameFr:
    'Creative Commons Attribution – Pas d’Utilisation Commerciale – Pas de Modification 4.0 International',
  summaryFr:
    'Vous pouvez partager ce document en citant l’auteur, sans usage commercial ni modification.',
  url: 'https://creativecommons.org/licenses/by-nc-nd/4.0/deed.fr',
};

// Copyright year: the publication year when known, otherwise the current year.
export function copyrightYear(publishedAt?: string): number {
  if (publishedAt) {
    const y = new Date(publishedAt).getFullYear();
    if (!Number.isNaN(y)) return y;
  }
  return new Date().getFullYear();
}
