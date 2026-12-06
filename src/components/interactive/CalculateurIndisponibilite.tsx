import { useId, useState } from 'react';
import {
  PERIODES,
  formatDuree,
  formatNombre,
  indisponibiliteAutoriseeMinutes,
  lireNombre,
  nombreDeNeuf,
} from '@/lib/dispo';

const PRESETS = ['99', '99,5', '99,9', '99,95', '99,99', '99,999'];

/** Objectif de disponibilité → indisponibilité autorisée sur chaque période. */
export default function CalculateurIndisponibilite({ initial = '99,9' }: { initial?: string }) {
  const [saisie, setSaisie] = useState(initial);
  const id = useId();
  const pct = lireNombre(saisie);
  const valide = !Number.isNaN(pct) && pct > 0 && pct < 100;
  const objectif = pct / 100;

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🧮 Calculateur : combien de panne un objectif autorise-t-il ?
      </p>
      <div className="outil-corps">
        <div className="outil-ligne">
          <label htmlFor={id}>Objectif de disponibilité</label>
          <input
            id={id}
            type="text"
            inputMode="decimal"
            value={saisie}
            onChange={(e) => setSaisie(e.target.value)}
            size={8}
          />
          <span>%</span>
        </div>
        <div className="outil-ligne" role="group" aria-label="Valeurs courantes">
          {PRESETS.map((p) => (
            <button
              key={p}
              type="button"
              className="outil-puce"
              aria-pressed={saisie === p}
              onClick={() => setSaisie(p)}
            >
              {p} %
            </button>
          ))}
        </div>
        <div aria-live="polite">
          {!valide ? (
            <p className="retour faux">Saisissez un pourcentage strictement entre 0 et 100.</p>
          ) : (
            <>
              <p>
                Soit <strong>{formatNombre(nombreDeNeuf(objectif), 1)}</strong> « neuf ». Indisponibilité
                maximale :
              </p>
              <table className="outil-table">
                <thead>
                  <tr>
                    <th scope="col">Période</th>
                    <th scope="col">Indisponibilité autorisée</th>
                  </tr>
                </thead>
                <tbody>
                  {PERIODES.map((p) => (
                    <tr key={p.id}>
                      <th scope="row">{p.libelle}</th>
                      <td>{formatDuree(indisponibiliteAutoriseeMinutes(objectif, p.heures))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
