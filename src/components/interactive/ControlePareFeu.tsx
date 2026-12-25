import { useId, useState } from 'react';
import { SITUATIONS_PAREFEU, controleNaif, controleStrict } from '@/lib/tracabilite';

/** Deux contrôles du pare-feu face à trois serveurs. */
export default function ControlePareFeu() {
  const [choix, setChoix] = useState(1);
  const id = useId();
  const s = SITUATIONS_PAREFEU[choix];

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🧱 Le contrôle dit-il vrai ?
      </p>
      <div className="outil-corps">
        <div className="outil-ligne" role="group" aria-label="État du serveur">
          {SITUATIONS_PAREFEU.map((x, i) => (
            <button key={x.libelle} type="button" className="outil-puce" aria-pressed={choix === i} onClick={() => setChoix(i)}>
              {x.libelle}
            </button>
          ))}
        </div>
        <div aria-live="polite">
          <p>
            Sortie de <code>ufw status</code> : <code>{s.sortie ?? 'ufw: command not found'}</code>. État réel : {s.reel}.
          </p>
          <dl className="outil-resultats">
            <div>
              <dt>
                <code>grep -q active</code>
              </dt>
              <dd>{controleNaif(s.sortie)}</dd>
              <dd className="outil-motif">Cherche un mot, n’importe où.</dd>
            </div>
            <div>
              <dt>
                <code>grep -qx 'Status: active'</code>
              </dt>
              <dd>{controleStrict(s.sortie)}</dd>
              <dd className="outil-motif">Compare la ligne entière, après avoir vérifié que la commande a marché.</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}
