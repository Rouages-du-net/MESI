import { useId, useState } from 'react';
import { alertesSauvegarde, type EtatNuit } from '@/lib/sauvegarde';

const NUITS = 10;
const LIBELLES: Record<EtatNuit, string> = { ok: '✅ réussie', echec: '❌ en échec', absente: '⬜ non exécutée' };
const SUIVANT: Record<EtatNuit, EtatNuit> = { ok: 'echec', echec: 'absente', absente: 'ok' };

const SCENARIOS: { libelle: string; nuits: EtatNuit[] }[] = [
  { libelle: 'Tout va bien', nuits: Array(NUITS).fill('ok') },
  { libelle: 'Un échec isolé', nuits: ['ok', 'ok', 'ok', 'echec', 'ok', 'ok', 'ok', 'ok', 'ok', 'ok'] },
  {
    libelle: 'La tâche planifiée a disparu',
    nuits: ['ok', 'ok', 'ok', 'ok', 'absente', 'absente', 'absente', 'absente', 'absente', 'absente'],
  },
];

/** Deux alertes, deux pannes : l'échec visible, et le silence de la tâche qui ne tourne plus. */
export default function SimulateurAlertesSauvegarde() {
  const [nuits, setNuits] = useState<EtatNuit[]>(SCENARIOS[2].nuits);
  const [seuil, setSeuil] = useState(26);
  const id = useId();
  const alertes = alertesSauvegarde(nuits, seuil);
  const vuesParEchecSeul = alertes.filter((a) => a.alerteEchec).length;
  const vuesAvecFraicheur = alertes.filter((a) => a.alerteEchec || a.alerteFraicheur).length;
  const nuitsSansSauvegarde = nuits.filter((n) => n !== 'ok').length;

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🔔 Simulateur : quelles alertes voit l’équipe le matin ?
      </p>
      <div className="outil-corps">
        <div className="outil-ligne" role="group" aria-label="Scénarios">
          {SCENARIOS.map((s) => (
            <button key={s.libelle} type="button" className="outil-puce" aria-pressed={s.nuits === nuits} onClick={() => setNuits(s.nuits)}>
              {s.libelle}
            </button>
          ))}
        </div>
        <div className="outil-curseur">
          <label htmlFor={`${id}-seuil`}>
            Alerte si aucune sauvegarde réussie depuis plus de <strong>{seuil} h</strong>
          </label>
          <input id={`${id}-seuil`} type="range" min={12} max={72} step={2} value={seuil} onChange={(e) => setSeuil(Number(e.target.value))} />
        </div>
        <table className="outil-table">
          <caption>Sauvegarde à 1 h 30, contrôle à 9 h 30. Cliquez sur une nuit pour changer son état.</caption>
          <thead>
            <tr>
              <th scope="col">Nuit</th>
              <th scope="col">Sauvegarde</th>
              <th scope="col">Alerte « échec »</th>
              <th scope="col">Alerte « pas de sauvegarde récente »</th>
            </tr>
          </thead>
          <tbody>
            {nuits.map((n, i) => (
              <tr key={i} className={n !== 'ok' && !alertes[i].alerteEchec && !alertes[i].alerteFraicheur ? 'maillon-faible' : ''}>
                <th scope="row">J{i + 1}</th>
                <td>
                  <button
                    type="button"
                    className="outil-bouton secondaire"
                    onClick={() => setNuits(nuits.map((x, k) => (k === i ? SUIVANT[x] : x)))}
                  >
                    {LIBELLES[n]}
                    <span className="sr-only"> (changer l’état de la nuit {i + 1})</span>
                  </button>
                </td>
                <td>{alertes[i].alerteEchec ? '🔔 oui' : '—'}</td>
                <td>{alertes[i].alerteFraicheur ? `🔔 oui (${alertes[i].ageDerniereReussieH} h)` : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <dl className="outil-resultats" aria-live="polite">
          <div>
            <dt>Nuits sans sauvegarde réussie</dt>
            <dd>{nuitsSansSauvegarde}</dd>
          </div>
          <div className={vuesParEchecSeul < nuitsSansSauvegarde ? 'depasse' : 'tenu'}>
            <dt>Matins avec une alerte, si l’on n’alerte que sur l’échec</dt>
            <dd>{vuesParEchecSeul}</dd>
          </div>
          <div className={vuesAvecFraicheur < nuitsSansSauvegarde ? 'depasse' : 'tenu'}>
            <dt>Matins avec une alerte, avec les deux alertes</dt>
            <dd>{vuesAvecFraicheur}</dd>
          </div>
        </dl>
        <p className="outil-note">
          Une tâche qui ne s’exécute plus (serveur réinstallé, tâche planifiée supprimée, compte
          expiré) n’envoie aucun message d’échec. Seule l’alerte sur l’âge de la dernière sauvegarde
          réussie la détecte. Un seuil trop court déclenche à chaque sauvegarde un peu longue ; trop
          long, il laisse passer des jours de perte.
        </p>
      </div>
    </section>
  );
}
