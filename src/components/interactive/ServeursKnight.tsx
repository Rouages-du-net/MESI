import { useState } from 'react';
import { serveursKnight, type ActionKnight } from '@/lib/operations';
import { Outil } from './commun';

const ACTIONS: { cle: ActionKnight; libelle: string; suite: string }[] = [
  { cle: 'retirer', libelle: 'Retirer le nouveau code partout', suite: 'C’est ce que l’équipe a fait. L’indicateur est toujours envoyé : l’ancienne fonction se réveille sur les huit serveurs.' },
  { cle: 'completer', libelle: 'Installer le nouveau code sur le 8e', suite: 'Cela aurait arrêté l’ancienne fonction. Encore fallait-il savoir que ce serveur était différent.' },
  { cle: 'couper', libelle: 'Couper le routeur d’ordres', suite: 'Plus aucun ordre ne part : une perte limitée et connue, le temps de comprendre. Souvent le bon premier geste.' },
];

/** Huit serveurs, un oublié : effet de trois décisions prises dans l'urgence. */
export default function ServeursKnight() {
  const [a, setA] = useState<ActionKnight>();
  const s = serveursKnight(a);
  const n = s.filter((x) => x.emballe).length;
  return (
    <Outil titre="🏦 9 h 30, le système s’emballe">
      <p className="outil-note">Que décidez-vous ? Dans la réalité, personne ne savait encore d’où venait le problème.</p>
      <div className="outil-ligne" role="group" aria-label="Décision">
        {ACTIONS.map((x) => <button key={x.cle} type="button" className="outil-puce" aria-pressed={a === x.cle} onClick={() => setA(x.cle)}>{x.libelle}</button>)}
      </div>
      <div aria-live="polite">
        <table className="outil-table">
          <caption>{n === 0 ? 'Aucun serveur ne s’emballe' : `${n} serveur${n > 1 ? 's' : ''} sur 8 s’emballe${n > 1 ? 'nt' : ''}`}</caption>
          <thead><tr><th scope="col">Serveur</th><th scope="col">Code</th><th scope="col">État</th></tr></thead>
          <tbody>
            {s.map((x, i) => (
              <tr key={i}><th scope="row">{i + 1}</th><td>{x.nouveau ? 'nouveau' : 'ancien'}</td><td>{x.emballe ? '🔥 s’emballe' : a === 'couper' ? '⏹️ coupé' : '✓ normal'}</td></tr>
            ))}
          </tbody>
        </table>
        {a && <p className={`retour ${a === 'retirer' ? 'faux' : 'juste'}`}>{ACTIONS.find((x) => x.cle === a)?.suite}</p>}
      </div>
    </Outil>
  );
}
