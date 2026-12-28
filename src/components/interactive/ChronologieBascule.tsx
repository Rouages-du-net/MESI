import { useId, useState } from 'react';
import { formatNombre, lireNombre } from '@/lib/dispo';
import { coupureToleree, etapesBascule, totalS } from '@/lib/redondance';

interface Valeurs {
  intervalle: string;
  seuil: string;
  delai: string;
  promotion: string;
  redirection: string;
}

const SCENARIOS: { libelle: string; v: Valeurs }[] = [
  {
    libelle: 'Keepalived, adresse IP virtuelle',
    v: { intervalle: '1', seuil: '3', delai: '0', promotion: '0', redirection: '1' },
  },
  {
    libelle: 'Contrôleur toutes les 5 s, bascule par le DNS',
    v: { intervalle: '5', seuil: '3', delai: '3', promotion: '3', redirection: '60' },
  },
  {
    libelle: 'Réglage trop nerveux',
    v: { intervalle: '1', seuil: '1', delai: '1', promotion: '10', redirection: '1' },
  },
];

const CHAMPS: { cle: keyof Valeurs; libelle: string; unite: string }[] = [
  { cle: 'intervalle', libelle: 'Intervalle entre deux vérifications', unite: 's' },
  { cle: 'seuil', libelle: 'Échecs consécutifs avant de basculer', unite: '' },
  { cle: 'delai', libelle: 'Délai d’attente d’une vérification', unite: 's' },
  { cle: 'promotion', libelle: 'Prise de rôle (promotion, démarrage)', unite: 's' },
  { cle: 'redirection', libelle: 'Redirection des clients (annonce de l’adresse, TTL DNS…)', unite: 's' },
];

const sec = (s: number) => (s < 120 ? `${formatNombre(s, 0)} s` : `${formatNombre(s / 60, 1)} min`);

/** Décompose la durée d'une bascule automatique et montre ce qu'un réglage nerveux fait risquer. */
export default function ChronologieBascule() {
  const [v, setV] = useState<Valeurs>(SCENARIOS[0].v);
  const id = useId();
  const n = (k: keyof Valeurs) => lireNombre(v[k]);
  const valide = n('intervalle') > 0 && Number.isInteger(n('seuil')) && n('seuil') >= 1 && ['delai', 'promotion', 'redirection'].every((k) => n(k as keyof Valeurs) >= 0);
  const etapes = valide
    ? etapesBascule({
        intervalleS: n('intervalle'),
        seuil: n('seuil'),
        delaiVerificationS: n('delai'),
        promotionS: n('promotion'),
        redirectionS: n('redirection'),
      })
    : [];
  const total = totalS(etapes);
  const tolere = valide ? coupureToleree(n('intervalle'), n('seuil')) : 0;

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        ⏲️ Chronologie : combien de temps dure une bascule automatique ?
      </p>
      <div className="outil-corps">
        <div className="outil-ligne" role="group" aria-label="Scénarios">
          {SCENARIOS.map((s) => (
            <button key={s.libelle} type="button" className="outil-puce" aria-pressed={s.v === v} onClick={() => setV(s.v)}>
              {s.libelle}
            </button>
          ))}
        </div>
        <table className="outil-table">
          <caption className="sr-only">Réglages de la bascule</caption>
          <tbody>
            {CHAMPS.map((c) => (
              <tr key={c.cle}>
                <th scope="row">
                  <label htmlFor={`${id}-${c.cle}`}>{c.libelle}</label>
                </th>
                <td className="avec-unite">
                  <input id={`${id}-${c.cle}`} type="text" inputMode="decimal" value={v[c.cle]} onChange={(e) => setV({ ...v, [c.cle]: e.target.value })} /> {c.unite}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div aria-live="polite">
          {valide ? (
            <>
              <dl className="outil-resultats">
                <div>
                  <dt>Durée de la bascule, au pire</dt>
                  <dd>{sec(total)}</dd>
                </div>
                <div className={tolere < 2 ? 'depasse' : ''}>
                  <dt>Coupure du lien de surveillance toujours sans effet, jusqu’à</dt>
                  <dd>{tolere === 0 ? '0 s : un seul échec suffit' : sec(tolere)}</dd>
                </div>
              </dl>
              <table className="outil-table">
                <caption>Où passe le temps</caption>
                <tbody>
                  {etapes.map((e) => (
                    <tr key={e.nom}>
                      <th scope="row">{e.nom}</th>
                      <td className="avec-unite">{sec(e.secondes)}</td>
                      <td style={{ width: '50%' }}>
                        <span className="barre" style={{ width: `${total ? (e.secondes / total) * 100 : 0}%` }} aria-hidden="true" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          ) : (
            <p className="retour faux">Intervalle positif, seuil entier d’au moins 1, autres durées positives ou nulles.</p>
          )}
        </div>
        <p className="outil-note">
          Au pire, la panne survient juste après une vérification réussie : il faut ensuite autant
          d’intervalles que d’échecs demandés, puis le délai d’attente de la dernière vérification.
          Une détection plus rapide raccourcit la bascule, mais une simple coupure réseau ou un
          ralentissement de quelques secondes déclenche alors une bascule inutile, avec ses propres
          risques.
        </p>
      </div>
    </section>
  );
}
