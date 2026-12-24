// Pure static legal page — cache for 1 week.
export const revalidate = 604800;

export default function MentionsLegalesPage() {
  return (
    <div className="container mx-auto max-w-4xl px-4 py-12">
      <h1 className="text-4xl font-bold mb-8">Mentions Légales</h1>

      <div className="prose prose-lg dark:prose-invert max-w-none">
        <h2>Éditeur du site</h2>
        <p>
          <strong>Nom :</strong> Yara Armel Désiré<br />
          <strong>Responsable de publication :</strong> Yara Armel Désiré<br />
          <strong>Email :</strong> armelyara@thedayinfo.com
        </p>

        <h2>Hébergement</h2>
        <p>
          <strong>Hébergeur :</strong> Firebase App Hosting (Google LLC)<br />
          <strong>Adresse :</strong> 1600 Amphitheatre Parkway, Mountain View, CA 94043, USA
        </p>

        <h2>Propriété intellectuelle</h2>
        <p>
          L&apos;ensemble du contenu de ce site (textes, images, vidéos) est protégé par le droit d&apos;auteur.
          Sauf mention contraire, toute reproduction, même partielle, est interdite sans autorisation préalable.
        </p>
        <p>
          Les publications de la rubrique <strong>Réflexions</strong> sont, sauf mention contraire sur leur page
          de téléchargement, mises à disposition sous licence{' '}
          <a
            href="https://creativecommons.org/licenses/by-nc-nd/4.0/deed.fr"
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-primary"
          >
            Creative Commons BY-NC-ND 4.0
          </a>{' '}
          (attribution, pas d&apos;usage commercial, pas de modification).
        </p>
      </div>
    </div>
  );
}