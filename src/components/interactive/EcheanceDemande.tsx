import { useId, useState } from 'react';
import { echeanceDemande, formatDate, lireDate } from '@/lib/rgpd';

const EXEMPLES = [
  { libelle: '9 février 2027', valeur: '2027-02-09' },
  { libelle: '31 janvier 2027', valeur: '2027-01-31' },
  { libelle: '1er avril 2027', valeur: '2027-04-01' },
];

/** Échéance de réponse à une demande d'exercice de droits (RGPD, art. 12.3). */
export default function EcheanceDemande() {
  const [saisie, setSaisie] = useState(EXEMPLES[0].valeur);
  const id = useId();
  const t = lireDate(saisie);
  const r = Number.isNaN(t) ? null : echeanceDemande(t);

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        📅 Quand faut-il avoir répondu ?
      </p>
      <div className="outil-corps">
        <div className="outil-ligne">
          <label htmlFor={`${id}-d`}>Demande reçue le</label>
          <input id={`${id}-d`} type="date" value={saisie} onChange={(e) => setSaisie(e.target.value)} />
        </div>
        <div className="outil-ligne" role="group" aria-label="Exemples de dates">
          {EXEMPLES.map((e) => (
            <button key={e.valeur} type="button" className="outil-puce" aria-pressed={saisie === e.valeur} onClick={() => setSaisie(e.valeur)}>
              {e.libelle}
            </button>
          ))}
        </div>
        <div aria-live="polite">
          {r ? (
            <>
              <dl className="outil-resultats">
                <div>
                  <dt>Alerte interne (10 jours avant)</dt>
                  <dd>{formatDate(r.alerte)}</dd>
                </div>
                <div>
                  <dt>Réponse au plus tard</dt>
                  <dd>{formatDate(r.echeance)}</dd>
                </div>
                <div>
                  <dt>Si prolongation annoncée à temps</dt>
                  <dd>{formatDate(r.prolongee)}</dd>
                </div>
              </dl>
              {r.reportee && (
                <p>
                  Un mois plus tard tombe le {formatDate(r.brute)}, qui n’est pas un jour ouvrable : l’échéance passe au jour
                  ouvrable suivant.
                </p>
              )}
            </>
          ) : (
            <p className="retour faux">Indiquez une date valide.</p>
          )}
        </div>
        <p className="outil-note">
          Jours fériés de droit commun en France ; l’Alsace-Moselle et l’outre-mer en ont d’autres. Ces dates sont des
          limites, pas des objectifs : le règlement demande une réponse « dans les meilleurs délais ».
        </p>
      </div>
    </section>
  );
}
