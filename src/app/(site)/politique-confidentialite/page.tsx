// Pure static privacy page — cache for 1 week.
export const revalidate = 604800;

const LAST_UPDATED = '23 novembre 2026';

export default function PolitiqueConfidentialitePage() {
  return (
    <div className="container mx-auto max-w-4xl px-4 py-12">
      <h1 className="text-4xl font-bold mb-2">Politique de Confidentialité</h1>
      <p className="text-sm text-muted-foreground mb-8">Dernière mise à jour : {LAST_UPDATED}</p>

      <div className="prose prose-lg dark:prose-invert max-w-none">
        <h2>Responsable du traitement</h2>
        <p>
          Le responsable du traitement des données est Yara Armel Désiré, éditeur du site The Day Info.
          Pour toute question ou demande relative à vos données : <strong>armelyara@thedayinfo.com</strong>.
        </p>

        <h2>Données collectées</h2>
        <ul>
          <li><strong>Adresse email</strong> : lors de l&apos;abonnement à la newsletter.</li>
          <li><strong>Nom ou pseudonyme et contenu</strong> : lorsque vous publiez un commentaire (ces éléments sont affichés publiquement et conservés dans notre base de données hébergée par Google Firestore).</li>
          <li><strong>Données techniques anti-abus</strong> : votre adresse IP est traitée pour limiter les abus (limitation du nombre de requêtes). Elle n&apos;est pas conservée en clair : seule une empreinte (hachage) est stockée temporairement.</li>
        </ul>

        <h2>Finalités et base légale</h2>
        <ul>
          <li><strong>Newsletter</strong> : vous informer de la publication ou de la mise à jour d&apos;articles — base légale : votre <em>consentement</em> (RGPD art. 6-1-a), retirable à tout moment.</li>
          <li><strong>Commentaires</strong> : permettre la participation aux discussions — base légale : votre consentement.</li>
          <li><strong>Sécurité / anti-abus</strong> : protéger le site contre les abus — base légale : <em>intérêt légitime</em> (RGPD art. 6-1-f).</li>
        </ul>

        <h2>Durée de conservation</h2>
        <ul>
          <li>Abonnés : jusqu&apos;à votre désabonnement ou votre demande de suppression.</li>
          <li>Commentaires : tant que l&apos;article associé est publié, ou jusqu&apos;à votre demande de suppression.</li>
          <li>Empreintes anti-abus : éphémères (fenêtre de quelques minutes).</li>
        </ul>

        <h2>Vos droits</h2>
        <p>
          Conformément au RGPD, vous disposez des droits d&apos;<strong>accès</strong>, de <strong>rectification</strong>,
          d&apos;<strong>effacement</strong>, de <strong>portabilité</strong>, d&apos;<strong>opposition</strong>,
          de <strong>limitation</strong> du traitement, et du droit de <strong>retirer votre consentement</strong> à tout moment.
          Vous pouvez exercer ces droits en nous écrivant à <strong>armelyara@thedayinfo.com</strong>, via le lien de désabonnement
          présent dans chaque email, ou depuis la page de désabonnement (qui permet aussi la suppression et l&apos;export de vos données).
        </p>

        <h2>Destinataires et sous-traitants</h2>
        <p>Pour fonctionner, le site s&apos;appuie sur les prestataires suivants :</p>
        <ul>
          <li><strong>Google LLC</strong> — hébergement et base de données (Firebase App Hosting, Firestore, Firebase Storage).</li>
          <li><strong>Resend, Inc.</strong> — envoi des emails de notification.</li>
          <li><strong>Google (API Gemini)</strong> — génération automatique de résumés et de traductions d&apos;articles.</li>
        </ul>
        <p>
          Les polices de caractères sont hébergées sur notre propre domaine : aucune donnée n&apos;est transmise à un service de
          polices tiers lors de votre visite.
        </p>

        <h2>Transfert hors Union européenne</h2>
        <p>
          Certains de ces prestataires (Google, Resend) sont établis aux États-Unis. Les transferts de données vers ces pays
          sont encadrés par des garanties appropriées (clauses contractuelles types et/ou mécanismes d&apos;adéquation en vigueur).
        </p>

        <h2>Cookies</h2>
        <p>
          Le site utilise uniquement un cookie de session strictement nécessaire à l&apos;authentification de l&apos;administration.
          Aucun cookie de suivi ou de publicité tiers n&apos;est utilisé.
        </p>

        <h2>Âge minimum</h2>
        <p>
          L&apos;abonnement et la publication de commentaires sont réservés aux personnes âgées d&apos;au moins 15 ans
          (RGPD art. 8). En dessous de cet âge, le consentement d&apos;un titulaire de l&apos;autorité parentale est requis.
        </p>
      </div>
    </div>
  );
}
