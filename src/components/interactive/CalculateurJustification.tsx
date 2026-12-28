import { useId, useState } from 'react';
import { formatNombre, lireNombre } from '@/lib/dispo';
import { justifier } from '@/lib/synthese';

interface Valeurs {
  dispo: string;
  mttr: string;
  objectif: string;
  coutHeure: string;
  coutPlan: string;
}

const LIVRE: Valeurs = { dispo: '96,2', mttr: '4,5', objectif: '99,5', coutHeure: '1085', coutPlan: '60000' };

const CHAMPS: { cle: keyof Valeurs; libelle: string; unite: string }[] = [
  { cle: 'dispo', libelle: 'Disponibilité mesurée sur un an', unite: '%' },
  { cle: 'mttr', libelle: 'Temps moyen de rétablissement', unite: 'h' },
  { cle: 'objectif', libelle: 'Objectif de disponibilité', unite: '%' },
  { cle: 'coutHeure', libelle: "Coût d'une heure d'indisponibilité", unite: '€' },
  { cle: 'coutPlan', libelle: 'Coût du plan la première année', unite: '€' },
];

const PRUDENCES = [1, 2, 3, 5];

const euros = (n: number) => `${formatNombre(Math.round(n / 100) * 100, 0)} €`;

/** Du constat (disponibilité, MTTR) au retour sur investissement, avec un facteur de prudence. */
export default function CalculateurJustification() {
  const [v, setV] = useState<Valeurs>(LIVRE);
  const [prudence, setPrudence] = useState(1);
  const id = useId();
  const n = (k: keyof Valeurs) => lireNombre(v[k]);
  const dispo = n('dispo') / 100;
  const objectif = n('objectif') / 100;
  const valide =
    dispo > 0 && dispo < 1 && objectif > 0 && objectif < 1 && n('mttr') > 0 && n('coutHeure') >= 0 && n('coutPlan') > 0;
  const b = valide
    ? justifier({ dispoMesuree: dispo, mttrH: n('mttr'), objectif, coutParHeure: n('coutHeure'), coutPlan: n('coutPlan'), prudence })
    : null;

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        💶 Calculateur : du constat au retour sur investissement
      </p>
      <div className="outil-corps">
        <table className="outil-table">
          <caption>Hypothèses (valeurs du corrigé par défaut)</caption>
          <tbody>
            {CHAMPS.map((c) => (
              <tr key={c.cle}>
                <th scope="row">
                  <label htmlFor={`${id}-${c.cle}`}>{c.libelle}</label>
                </th>
                <td className="avec-unite">
                  <input
                    id={`${id}-${c.cle}`}
                    type="text"
                    inputMode="decimal"
                    value={v[c.cle]}
                    onChange={(e) => setV({ ...v, [c.cle]: e.target.value })}
                  />{' '}
                  {c.unite}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="outil-ligne" role="group" aria-label="Prudence sur le coût horaire">
          <span>Coût horaire divisé par</span>
          {PRUDENCES.map((p) => (
            <button
              key={p}
              type="button"
              className="outil-puce"
              aria-pressed={prudence === p}
              onClick={() => setPrudence(p)}
            >
              {p === 1 ? '1 (hypothèse du corrigé)' : p}
            </button>
          ))}
          <button type="button" className="outil-bouton secondaire" onClick={() => { setV(LIVRE); setPrudence(1); }}>
            ↺ Valeurs du corrigé
          </button>
        </div>

        <div aria-live="polite">
          {b ? (
            <dl className="outil-resultats">
              <div>
                <dt>Indisponibilité actuelle</dt>
                <dd>{formatNombre(b.heuresActuelles, 0)} h/an</dd>
              </div>
              <div>
                <dt>Nombre d'incidents</dt>
                <dd>≈ {formatNombre(b.incidents, 0)} par an</dd>
              </div>
              <div>
                <dt>Indisponibilité visée</dt>
                <dd>{formatNombre(b.heuresCibles, 1)} h/an</dd>
              </div>
              <div>
                <dt>Heures évitées</dt>
                <dd>{formatNombre(b.heuresEvitees, 0)} h/an</dd>
              </div>
              <div>
                <dt>Coût horaire retenu</dt>
                <dd>{formatNombre(b.coutHoraireRetenu, 0)} €</dd>
              </div>
              <div>
                <dt>Gain annuel</dt>
                <dd>≈ {euros(b.gain)}</dd>
              </div>
              <div className={b.roiPct >= 0 ? 'tenu' : 'depasse'}>
                <dt>Retour la première année</dt>
                <dd>{formatNombre(b.roiPct, 0)} %</dd>
              </div>
              <div>
                <dt>Délai de retour</dt>
                <dd>{Number.isFinite(b.delaiMois) ? `${formatNombre(b.delaiMois, 1)} mois` : 'jamais'}</dd>
              </div>
            </dl>
          ) : (
            <p className="retour faux">
              Saisissez des pourcentages entre 0 et 100, un temps de rétablissement et un coût du plan positifs.
            </p>
          )}
        </div>
        <p className="outil-note">
          Ce calcul compare des options, il ne fait pas une comptabilité : le coût horaire est une
          hypothèse, et dans un modèle par abonnement une heure d'arrêt ne fait pas perdre
          directement le chiffre d'affaires de l'heure.
        </p>
      </div>
    </section>
  );
}
