import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader } from '@/components/site/PageHeader';

export const metadata: Metadata = { title: 'FAQ — Questions fréquentes' };

const FAQ: [string, string][] = [
  ['Comment vais-je recevoir mon jeu ?', 'Dès que le paiement est confirmé par nos serveurs, la clé (ou le lien de téléchargement) s\'affiche sur la page de confirmation, dans votre espace client (Mes produits numériques) et vous recevez un e-mail de livraison. Aucune intervention manuelle n\'est nécessaire.'],
  ['Comment activer une clé ?', 'Chaque clé s\'active sur la plateforme indiquée lors de l\'achat : PlayStation Store pour PS5/PS4, Microsoft Store pour Xbox, Steam ou le launcher de l\'éditeur pour PC, Nintendo eShop pour Switch. Le jeu se télécharge ensuite depuis la boutique officielle.'],
  ['Quels moyens de paiement acceptez-vous ?', 'Le paiement se fait via SaaSPay : Mobile Money (MTN MoMo, Moov Money, Celtiis Cash…) et les moyens proposés par le prestataire sur sa page sécurisée.'],
  ['Mon paiement est « en attente », que faire ?', 'Certains opérateurs confirment le paiement après quelques instants. La page se met à jour automatiquement et vous recevez un e-mail dès la confirmation. Vous ne serez jamais débité deux fois pour la même commande.'],
  ['Le site distribue-t-il les fichiers des jeux ?', 'Non. Nous vendons des clés et licences officielles. Les seuls fichiers proposés au téléchargement sont des contenus dont la boutique détient les droits de distribution.'],
  ['Ma clé ne fonctionne pas.', 'Ouvrez une demande depuis la page Support avec votre numéro de commande : après vérification, la clé est remplacée ou remboursée (voir la politique de remboursement).'],
  ['Combien de fois puis-je télécharger un fichier ?', 'Chaque lien de téléchargement est temporaire et à usage unique ; vous pouvez en générer un nouveau depuis votre espace, dans la limite indiquée sur la fiche du produit.'],
  ['Dois-je créer un compte ?', 'Ce n\'est pas obligatoire : un lien sécurisé vous est envoyé par e-mail. Un compte vous permet toutefois de retrouver toutes vos clés et tous vos téléchargements au même endroit.'],
];

export default function FaqPage() {
  return (
    <>
      <PageHeader title="Questions fréquentes" eyebrow="Aide" crumbs={[{ href: '/faq', label: 'FAQ' }]} />
      <div className="container-x max-w-3xl space-y-3 py-12">
        {FAQ.map(([q, a]) => (
          <details key={q} className="card group p-5 open:border-accent/30">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display font-semibold uppercase tracking-wide">{q}<span className="text-2xl text-accent transition group-open:rotate-45">+</span></summary>
            <p className="mt-3 leading-relaxed text-white/70">{a}</p>
          </details>
        ))}
        <p className="pt-6 text-sm text-muted">Pas de réponse ? <Link href="/support" className="text-white underline">Contactez le support</Link>.</p>
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }).replace(/</g, '\\u003c') }} />
    </>
  );
}
