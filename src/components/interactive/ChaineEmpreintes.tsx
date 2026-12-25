import { useEffect, useId, useState } from 'react';
import { JOURNAL_ADMIN, chainer, verifierAncre, verifierChaine, type Ancre } from '@/lib/tracabilite';

/** Altérer un journal chaîné, puis recalculer la chaîne : seule l'ancre externe révèle la fraude. */
export default function ChaineEmpreintes() {
  const [lignes, setLignes] = useState(JOURNAL_ADMIN);
  const [calculees, setCalculees] = useState<string[]>([]);
  const [chaine, setChaine] = useState<string[]>([]);
  const [ancre, setAncre] = useState<Ancre | null>(null);
  const id = useId();

  useEffect(() => {
    let actif = true;
    void chainer(JOURNAL_ADMIN).then((c) => {
      if (!actif) return;
      setChaine(c);
      setAncre({ n: c.length, empreinte: c[c.length - 1] });
    });
    return () => {
      actif = false;
    };
  }, []);
  useEffect(() => {
    let actif = true;
    void chainer(lignes).then((c) => actif && setCalculees(c));
    return () => {
      actif = false;
    };
  }, [lignes]);

  const pret = ancre !== null && calculees.length === lignes.length;
  const local = verifierChaine(chaine, calculees);
  const externe = ancre && verifierAncre(ancre, calculees);
  const purge = JOURNAL_ADMIN[2];

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🔗 Essayez d’effacer vos traces
      </p>
      <div className="outil-corps">
        <p className="outil-note">Le journal est scellé. La dernière empreinte, l’ancre, a été déposée sur une autre machine.</p>
        <ol>
          {lignes.map((l, i) => (
            <li key={`${i}-${l}`} style={{ overflowWrap: 'anywhere' }}>
              <code>{l.slice(11, 19)} {l.slice(26)}</code>
              <br />
              <small>empreinte {calculees[i]?.slice(0, 12) ?? '…'}</small>
            </li>
          ))}
        </ol>
        <div className="outil-ligne" role="group" aria-label="Actions du fraudeur">
          <button type="button" className="outil-bouton" disabled={!lignes.includes(purge)} onClick={() => setLignes(lignes.filter((l) => l !== purge))}>
            1. Supprimer la purge
          </button>
          <button type="button" className="outil-bouton" disabled={!pret || local.ok} onClick={() => setChaine(calculees)}>
            2. Recalculer la chaîne
          </button>
          <button
            type="button"
            className="outil-bouton"
            onClick={() => {
              setLignes(JOURNAL_ADMIN);
              void chainer(JOURNAL_ADMIN).then(setChaine);
            }}
          >
            Recommencer
          </button>
        </div>
        <div aria-live="polite">
          {pret && externe && (
            <dl className="outil-resultats">
              <div>
                <dt>Contrôle sur la machine</dt>
                <dd>{local.ok ? '✓' : '✗'} {local.message}</dd>
              </div>
              <div>
                <dt>Contrôle avec l’ancre externe</dt>
                <dd>{externe.ok ? '✓' : '✗'} {externe.message}</dd>
              </div>
            </dl>
          )}
        </div>
      </div>
    </section>
  );
}
