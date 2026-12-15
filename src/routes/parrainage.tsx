import { createFileRoute, Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { useTranslation } from "@/lib/i18n";
import { BRAND_NAME, SITE_URL } from "@/lib/site";
import { LegalPage, ContactMail, type LegalSection } from "@/components/legal/LegalPage";

/** Date de la dernière modification de CES règles (affichée en haut de la page). */
const REFERRAL_UPDATED = { fr: "15 décembre 2026", en: "15 December 2026" };

export const Route = createFileRoute("/parrainage")({
  loader: async () => {
    const { data } = await supabase.rpc("founder_places_left" as never);
    return { placesLeft: typeof data === "number" ? data : null };
  },
  head: () => ({
    meta: [
      { title: `Parrainage et badge Créateur fondateur — ${BRAND_NAME}` },
      { name: "description", content: `Les règles complètes du parrainage ${BRAND_NAME} : invite 3 créateurs, deviens l'un des 100 Créateurs fondateurs. Sans argent, à vie.` },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/parrainage` }],
  }),
  component: ReferralRules,
});

// Règles écrites comme les programmes de parrainage connus (Vinted, Airbnb, ShopMy) :
// qui peut participer, ce qui compte, ce qu'on gagne exactement, ce qu'on ne gagne pas, et la triche.
function ReferralRules() {
  const { lang } = useTranslation();
  const en = lang === "en";
  const { placesLeft } = Route.useLoaderData();
  const left = placesLeft ?? 100;

  const sections: LegalSection[] = en
    ? [
        {
          id: "how",
          title: "How it works",
          short: "Invite 3 creators with your link. Once each of them has published 3 looks, you become a Founding creator.",
          body: (
            <ul>
              <li>Your personal invite link is in your space, under “Invite creators”.</li>
              <li>A creator counts for you if they create their account through your link (it is remembered for 30 days on their device) and then publish 3 looks that stay visible.</li>
              <li>As soon as 3 of your invitees count, the badge is given to you automatically. You get a notification.</li>
            </ul>
          ),
        },
        {
          id: "places",
          title: "Only 100 places",
          short: `There will only ever be 100 Founding creators. ${left} places left right now.`,
          body: <p>Places go in order of arrival: the first 100 creators to reach 3 validated invitees. When the 100 places are taken, the programme closes and no new badge is given.</p>,
        },
        {
          id: "rewards",
          title: "What you get, exactly",
          short: "A lifetime badge, a spot on the home page, Hurry Pro free for life, and early access.",
          body: (
            <ul>
              <li><strong>The “Founding creator no. X” badge</strong> on your page, for life.</li>
              <li><strong>A spot in the “Founding creators” section</strong> of the home page, for as long as the section exists.</li>
              <li><strong>Hurry Pro free for life</strong>: if a paid subscription for creators is launched one day, you won't pay for it.</li>
              <li><strong>Early access</strong> to new features before everyone else.</li>
            </ul>
          ),
        },
        {
          id: "not",
          title: "What you don't get",
          short: "No money. And nothing is taken from the creators you invite.",
          body: (
            <ul>
              <li>No payment, cash bonus or commission is linked to referral.</li>
              <li>Your invitees lose nothing: they keep everything they would have had without you.</li>
              <li>If one day a money-related reward is planned, these rules will say so in writing beforehand, and nothing will apply without your agreement.</li>
            </ul>
          ),
        },
        {
          id: "cheating",
          title: "Cheating",
          short: "Fake accounts and fake looks don't count, and can cost you the badge.",
          body: (
            <ul>
              <li>Looks removed or hidden by moderation don't count.</li>
              <li>Fake accounts, accounts you create yourself, or bought accounts don't count.</li>
              <li>In case of cheating, the badge and its benefits can be withdrawn. A person decides, you are informed of why, and you can contest it by writing to <ContactMail />.</li>
            </ul>
          ),
        },
        {
          id: "changes",
          title: "Changes",
          short: "If these rules change, the date at the top changes and a badge already won stays yours.",
          body: <p>A badge already obtained is never withdrawn because of a change of rules (only for cheating). These rules complete the <Link to="/conditions">Terms of use</Link>.</p>,
        },
      ]
    : [
        {
          id: "fonctionnement",
          title: "Comment ça marche",
          short: "Invite 3 créateurs avec ton lien. Dès que chacun a publié 3 looks, tu deviens Créateur fondateur.",
          body: (
            <ul>
              <li>Ton lien d'invitation perso est dans ton espace, rubrique « Inviter des créateurs ».</li>
              <li>Un créateur compte pour toi s'il crée son compte avec ton lien (gardé 30 jours sur son appareil), puis publie 3 looks qui restent en ligne.</li>
              <li>Dès que 3 de tes invités comptent, le badge t'est donné automatiquement. Tu reçois une notification.</li>
            </ul>
          ),
        },
        {
          id: "places",
          title: "100 places seulement",
          short: `Il n'y aura jamais plus de 100 Créateurs fondateurs. Il reste ${left} places en ce moment.`,
          body: <p>Les places sont données dans l'ordre d'arrivée : les 100 premiers créateurs à atteindre 3 invités validés. Quand les 100 places sont prises, le programme se ferme et plus aucun badge n'est donné.</p>,
        },
        {
          id: "recompenses",
          title: "Ce que tu gagnes, exactement",
          short: "Un badge à vie, une place sur l'accueil, Hurry Pro gratuit à vie et l'accès en avant-première.",
          body: (
            <ul>
              <li><strong>Le badge « Créateur fondateur n°X »</strong> sur ta page, à vie.</li>
              <li><strong>Une place dans la section « Créateurs fondateurs »</strong> de l'accueil, tant que cette section existe.</li>
              <li><strong>Hurry Pro gratuit à vie</strong> : si un abonnement payant pour les créateurs est lancé un jour, tu ne le paieras pas.</li>
              <li><strong>L'accès en avant-première</strong> aux nouveautés, avant tout le monde.</li>
            </ul>
          ),
        },
        {
          id: "pas-inclus",
          title: "Ce que tu ne gagnes pas",
          short: "Pas d'argent. Et rien n'est pris aux créateurs que tu invites.",
          body: (
            <ul>
              <li>Aucun paiement, bonus en argent ni commission n'est lié au parrainage.</li>
              <li>Tes invités ne perdent rien : ils gardent tout ce qu'ils auraient eu sans toi.</li>
              <li>Si une récompense liée à de l'argent est prévue un jour, ces règles le diront par écrit avant, et rien ne s'appliquera sans ton accord.</li>
            </ul>
          ),
        },
        {
          id: "triche",
          title: "La triche",
          short: "Les faux comptes et les faux looks ne comptent pas, et peuvent faire perdre le badge.",
          body: (
            <ul>
              <li>Les looks supprimés ou masqués par la modération ne comptent pas.</li>
              <li>Les faux comptes, les comptes créés par toi-même ou achetés ne comptent pas.</li>
              <li>En cas de triche, le badge et ses avantages peuvent être retirés. Une personne décide, tu es prévenu de la raison, et tu peux contester en écrivant à <ContactMail />.</li>
            </ul>
          ),
        },
        {
          id: "changements",
          title: "Changements",
          short: "Si ces règles changent, la date en haut change, et un badge déjà gagné reste à toi.",
          body: <p>Un badge déjà obtenu n'est jamais retiré à cause d'un changement de règles (seulement pour triche). Ces règles complètent les <Link to="/conditions">Conditions d'utilisation</Link>.</p>,
        },
      ];

  return (
    <LegalPage
      path="/parrainage"
      title={en ? "Referral and Founding creator badge" : "Parrainage et badge Créateur fondateur"}
      updated={en ? REFERRAL_UPDATED.en : REFERRAL_UPDATED.fr}
      essentials={
        en
          ? ["3 invited creators with 3 looks each = Founding creator.", `Only 100 places. ${left} left.`, "No money, nothing taken from anyone.", "A badge won is yours for life."]
          : ["3 créateurs invités avec 3 looks chacun = Créateur fondateur.", `100 places seulement. Il en reste ${left}.`, "Pas d'argent, rien n'est pris à personne.", "Un badge gagné est à toi à vie."]
      }
      sections={sections}
    />
  );
}
