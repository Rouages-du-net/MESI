import { useId, useState } from 'react';
import { LIBELLES_ETAT, etatConformite, validiteDeclaration } from '@/lib/accessibilite';
import { formatDate, lireDate } from '@/lib/rgpd';

/** État de conformité à afficher et validité de la déclaration ; comparaison avec la bêta du RGAA 5. */
export default function EtatConformite() {
  const [publiee, setPubliee] = useState('2024-03-15');
  const [controle, setControle] = useState('2026-12-24');
  const [refonte, setRefonte] = useState(false);
  const [taux, setTaux] = useState(82);
  const [bloquant, setBloquant] = useState(true);
  const id = useId();

  const p = lireDate(publiee);
  const c = lireDate(controle);
  const v = Number.isNaN(p) || Number.isNaN(c) || c < p ? null : validiteDeclaration(p, c, refonte);
  const pointBloquant = bloquant && taux < 100;

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🏷️ Que doit afficher la page d’accueil ?
      </p>
      <div className="outil-corps">
        <div className="outil-ligne">
          <label htmlFor={`${id}-p`}>Déclaration publiée, après audit, le</label>
          <input id={`${id}-p`} type="date" value={publiee} onChange={(e) => setPubliee(e.target.value)} />
        </div>
        <div className="outil-ligne">
          <label htmlFor={`${id}-c`}>Site consulté le</label>
          <input id={`${id}-c`} type="date" value={controle} onChange={(e) => setControle(e.target.value)} />
        </div>
        <label>
          <input type="checkbox" checked={refonte} onChange={(e) => setRefonte(e.target.checked)} /> Le site a été refondu depuis
        </label>
        <div className="outil-curseur">
          <label htmlFor={`${id}-t`}>
            Critères respectés : <strong>{taux} %</strong>
          </label>
          <input id={`${id}-t`} type="range" min={0} max={100} value={taux} onChange={(e) => setTaux(Number(e.target.value))} />
        </div>
        <label>
          <input type="checkbox" checked={pointBloquant} disabled={taux === 100} onChange={(e) => setBloquant(e.target.checked)} /> Un
          défaut empêche de terminer une démarche (point bloquant)
        </label>
        <div aria-live="polite">
          {v ? (
            <>
              <dl className="outil-resultats">
                <div>
                  <dt>Mention à afficher (RGAA 4.1.2)</dt>
                  <dd>Accessibilité : {LIBELLES_ETAT[etatConformite('4', v.valide, taux, pointBloquant)]}</dd>
                </div>
                <div>
                  <dt>Avec la bêta du RGAA 5, pas encore applicable</dt>
                  <dd>Accessibilité : {LIBELLES_ETAT[etatConformite('5', v.valide, taux, pointBloquant)]}</dd>
                </div>
              </dl>
              <p className={`retour ${v.valide ? 'juste' : 'faux'}`}>
                {v.valide
                  ? `Déclaration valable jusqu’au ${formatDate(v.limite)}, sauf refonte d’ici là.`
                  : refonte
                    ? 'La refonte rend la déclaration caduque : il faut un nouvel audit.'
                    : `Déclaration expirée depuis le ${formatDate(v.limite)} : il faut un nouvel audit.`}
              </p>
            </>
          ) : (
            <p className="retour faux">Indiquez deux dates, la consultation après la publication.</p>
          )}
        </div>
      </div>
    </section>
  );
}
