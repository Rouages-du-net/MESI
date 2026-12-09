import { useId, useState } from 'react';
import { CHANTIERS, HORIZONS, LIBELLE_NIVEAU, comparerAuPlan, type Horizon } from '@/lib/cas-pme';

const libelleHorizon = (h: Horizon) => HORIZONS.find((x) => x.cle === h)!.libelle;

const VIDES: Record<number, Horizon | ''> = Object.fromEntries(CHANTIERS.map((c) => [c.n, '']));

/** Le lecteur place les douze constats du diagnostic dans le temps, puis compare avec le plan proposé. */
export default function ExerciceChantiersPme() {
  const [reponses, setReponses] = useState<Record<number, Horizon | ''>>(VIDES);
  const [compare, setCompare] = useState(false);
  const id = useId();
  const bilan = comparerAuPlan(reponses);
  const complet = bilan.lignes.every((l) => l.statut !== 'vide');
  const maj = (n: number, h: Horizon | '') => {
    setReponses({ ...reponses, [n]: h });
    setCompare(false);
  };
  const parHorizon = HORIZONS.map((h) => ({
    h,
    n: Object.values(reponses).filter((r) => r === h.cle).length,
  }));

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🗓️ Exercice : à vous d’établir les priorités
      </p>
      <div className="outil-corps">
        <p>
          Vous êtes l’administratrice, avec deux jours par semaine, le développeur un jour par
          semaine, et un prestataire pour trois tâches précises. Échéance non négociable : le Black
          Friday du vendredi 27 novembre 2026. Pour chaque constat, choisissez quand le chantier
          doit <strong>commencer</strong>. Tout ne peut pas commencer tout de suite.
        </p>
        <ol className="chantiers-pme">
          {CHANTIERS.map((c) => {
            const l = bilan.lignes.find((x) => x.n === c.n)!;
            return (
              <li key={c.n} value={c.n}>
                <div className="outil-ligne">
                  <label htmlFor={`${id}-${c.n}`} className="chantier-libelle">
                    {c.constat}{' '}
                    <span className="outil-note">
                      (gravité {LIBELLE_NIVEAU[c.gravite]}, probabilité {LIBELLE_NIVEAU[c.probabilite]})
                    </span>
                  </label>
                  <select id={`${id}-${c.n}`} value={reponses[c.n]} onChange={(e) => maj(c.n, e.target.value as Horizon | '')}>
                    <option value="">— quand ? —</option>
                    {HORIZONS.map((h) => (
                      <option key={h.cle} value={h.cle}>
                        {h.libelle}
                      </option>
                    ))}
                  </select>
                </div>
                {compare && l.statut !== 'vide' && (
                  <div>
                    <p className={l.statut === 'eloigne' ? 'retour faux' : 'retour juste'}>
                      {l.statut === 'identique' ? '✅ Comme le plan.' : l.statut === 'voisin' ? '🟡 Proche du plan' : '❌ Loin du plan'}
                      {l.statut !== 'identique' && ` : le plan le fait commencer ${libelleHorizon(c.horizonPlan).replace(/^./, (x) => x.toLowerCase())}.`}
                    </p>
                    <p className="outil-note">{c.justification}</p>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
        <p className="outil-note">
          Répartition actuelle : {parHorizon.map(({ h, n }) => `${n} « ${h.libelle.split(' (')[0]} »`).join(', ')}.
        </p>
        <div className="outil-ligne">
          <button type="button" className="outil-bouton" onClick={() => setCompare(true)}>
            Comparer avec le plan proposé
          </button>
          <button
            type="button"
            className="outil-bouton secondaire"
            onClick={() => {
              setReponses(VIDES);
              setCompare(false);
            }}
          >
            Recommencer
          </button>
        </div>
        <div aria-live="polite">
          {compare && (
            <>
              <dl className="outil-resultats">
                <div className={bilan.identiques === CHANTIERS.length ? 'tenu' : undefined}>
                  <dt>Comme le plan</dt>
                  <dd>
                    {bilan.identiques} sur {CHANTIERS.length}
                    {!complet && ' (réponses incomplètes)'}
                  </dd>
                </div>
                <div>
                  <dt>À un horizon près</dt>
                  <dd>{bilan.voisins}</dd>
                </div>
                <div className={bilan.eloignes > 0 ? 'depasse' : undefined}>
                  <dt>Éloignés du plan</dt>
                  <dd>{bilan.eloignes}</dd>
                </div>
              </dl>
              {parHorizon[0].n > 5 && (
                <p className="retour faux">
                  Vous faites commencer {parHorizon[0].n} chantiers dans les deux premières semaines :
                  avec une personne et demie, c’est n’en finir aucun.
                </p>
              )}
              <p className="outil-note">
                Le plan n’est pas la seule réponse juste. Un écart se défend s’il s’appuie sur le
                même raisonnement : d’abord ce qui est <strong>imminent et rapide à corriger</strong>,
                puis ce qui est <strong>irréparable</strong> et demande du temps, enfin ce qui a une
                échéance connue mais lointaine, en gardant assez d’avance pour la tenir.
              </p>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
