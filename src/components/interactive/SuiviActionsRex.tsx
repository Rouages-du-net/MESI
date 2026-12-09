import { useId, useState } from 'react';
import { formatNombre } from '@/lib/dispo';
import { ACTIONS_SUIVIES, jourSemaine, suiviActions, type EtatAction } from '@/lib/retex';

const DATES = ['2026-02-27', '2026-03-16', '2026-04-01'];

const dateFr = (d: string) => {
  const [a, m, j] = d.split('-');
  return `${jourSemaine(d)} ${j}/${m}/${a}`;
};

function etat(a: EtatAction): string {
  if (a.statut === 'faite') return a.efficaciteVerifiee ? '✅ faite, efficacité vérifiée' : '⚠️ faite, efficacité non vérifiée';
  if (a.retard > 0) return `❌ en retard de ${a.retard} j`;
  return a.statut === 'en-cours' ? 'en cours, dans les délais' : 'à faire, dans les délais';
}

/** Revue mensuelle des actions de REX : en retard, faites sans vérification, taux de réalisation. */
export default function SuiviActionsRex() {
  const [date, setDate] = useState('2026-03-16');
  const id = useId();
  const b = suiviActions(ACTIONS_SUIVIES, date);

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        📋 Suivi : la revue mensuelle des actions de REX
      </p>
      <div className="outil-corps">
        <div className="outil-ligne" role="group" aria-label="Date de la revue">
          <span>Revue du</span>
          {DATES.map((d) => (
            <button key={d} type="button" className="outil-puce" aria-pressed={date === d} onClick={() => setDate(d)}>
              {dateFr(d)}
            </button>
          ))}
        </div>
        <p className="outil-note">Les statuts sont ceux relevés le lundi 16 mars ; seule la date de la revue change.</p>
        <div aria-live="polite">
          <table className="outil-table">
            <caption>Actions des REX 12 (incident fil rouge) et 14</caption>
            <thead>
              <tr>
                <th scope="col">Réf.</th>
                <th scope="col">Action</th>
                <th scope="col">Responsable</th>
                <th scope="col">Échéance</th>
                <th scope="col">État</th>
              </tr>
            </thead>
            <tbody>
              {b.actions.map((a) => (
                <tr key={a.reference} className={a.retard > 0 ? 'maillon-faible' : undefined}>
                  <th scope="row">{a.reference}</th>
                  <td>{a.libelle}</td>
                  <td>{a.responsable}</td>
                  <td className="avec-unite">{dateFr(a.echeance)}</td>
                  <td>{etat(a)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <dl className="outil-resultats">
            <div>
              <dt>Actions faites</dt>
              <dd>
                {b.faites} / {b.total} ({formatNombre((b.faites / b.total) * 100, 0)} %)
              </dd>
            </div>
            <div className={b.enRetard.length ? 'depasse' : 'tenu'}>
              <dt>En retard</dt>
              <dd>{b.enRetard.length}</dd>
            </div>
            <div className={b.faitesNonVerifiees.length ? 'depasse' : 'tenu'}>
              <dt>Faites, efficacité non vérifiée</dt>
              <dd>{b.faitesNonVerifiees.length}</dd>
            </div>
            <div>
              <dt>Faites et vérifiées ÷ échues</dt>
              <dd>
                {b.tauxFaitesVerifieesEchues === null
                  ? '—'
                  : `${b.echues ? Math.round((b.tauxFaitesVerifieesEchues * b.echues) / 100) : 0} / ${b.echues} (${formatNombre(b.tauxFaitesVerifieesEchues, 0)} %)`}
              </dd>
            </div>
          </dl>
        </div>
        <p className="outil-note">
          Une action est en retard si elle n’est pas faite et que son échéance est dépassée. Le
          dernier indicateur est celui de la synthèse de la partie : il ne compte que les actions
          dont l’échéance est passée, et seulement si leur effet a été vérifié.
        </p>
      </div>
    </section>
  );
}
