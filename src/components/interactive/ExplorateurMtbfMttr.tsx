import { useId, useState } from 'react';
import {
  disponibiliteDepuisMtbfMttr,
  formatDuree,
  formatNombre,
  formatPct,
  indisponibiliteAutoriseeMinutes,
  nombreDeNeuf,
} from '@/lib/dispo';

// Curseurs logarithmiques : un cran de curseur multiplie la valeur par un facteur constant.
const MTBF_MIN = 1; // heures
const MTBF_MAX = 10_000;
const MTTR_MIN = 1 / 60; // 1 minute
const MTTR_MAX = 48;
const CRANS = 200;

const versCurseur = (v: number, min: number, max: number) =>
  Math.round((Math.log(v / min) / Math.log(max / min)) * CRANS);
const depuisCurseur = (c: number, min: number, max: number) => min * (max / min) ** (c / CRANS);
const borne = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** Fait varier MTBF et MTTR et montre l'effet sur la disponibilité. */
export default function ExplorateurMtbfMttr({
  mtbfInitial = 720,
  mttrInitial = 2,
}: {
  mtbfInitial?: number;
  mttrInitial?: number;
}) {
  const [mtbf, setMtbf] = useState(mtbfInitial);
  const [mttr, setMttr] = useState(mttrInitial);
  const id = useId();
  const a = disponibiliteDepuisMtbfMttr(mtbf, mttr);
  const pannesParMois = 730 / (mtbf + mttr);

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🎛️ Explorateur : fiabilité (MTBF) ou rapidité de réparation (MTTR) ?
      </p>
      <div className="outil-corps">
        <div className="outil-curseur">
          <label htmlFor={`${id}-mtbf`}>
            MTBF : <strong>{formatDuree(mtbf * 60)}</strong> entre deux pannes
          </label>
          <input
            id={`${id}-mtbf`}
            type="range"
            min={0}
            max={CRANS}
            value={versCurseur(mtbf, MTBF_MIN, MTBF_MAX)}
            aria-valuetext={formatDuree(mtbf * 60)}
            onChange={(e) => setMtbf(depuisCurseur(Number(e.target.value), MTBF_MIN, MTBF_MAX))}
          />
        </div>
        <div className="outil-curseur">
          <label htmlFor={`${id}-mttr`}>
            MTTR : <strong>{formatDuree(mttr * 60)}</strong> pour rétablir le service
          </label>
          <input
            id={`${id}-mttr`}
            type="range"
            min={0}
            max={CRANS}
            value={versCurseur(mttr, MTTR_MIN, MTTR_MAX)}
            aria-valuetext={formatDuree(mttr * 60)}
            onChange={(e) => setMttr(depuisCurseur(Number(e.target.value), MTTR_MIN, MTTR_MAX))}
          />
        </div>
        <div className="outil-ligne">
          <button
            type="button"
            className="outil-bouton"
            onClick={() => setMtbf((v) => borne(v * 2, MTBF_MIN, MTBF_MAX))}
          >
            MTBF × 2
          </button>
          <button
            type="button"
            className="outil-bouton"
            onClick={() => setMttr((v) => borne(v / 2, MTTR_MIN, MTTR_MAX))}
          >
            MTTR ÷ 2
          </button>
          <button
            type="button"
            className="outil-bouton secondaire"
            onClick={() => {
              setMtbf(mtbfInitial);
              setMttr(mttrInitial);
            }}
          >
            ↺ Revenir au départ
          </button>
        </div>
        <dl className="outil-resultats" aria-live="polite">
          <div>
            <dt>Disponibilité</dt>
            <dd>{formatPct(a)}</dd>
          </div>
          <div>
            <dt>« Neuf »</dt>
            <dd>{formatNombre(nombreDeNeuf(a), 1)}</dd>
          </div>
          <div>
            <dt>Pannes par mois</dt>
            <dd>{formatNombre(pannesParMois, pannesParMois < 1 ? 2 : 1)}</dd>
          </div>
          <div>
            <dt>Indisponibilité par mois</dt>
            <dd>{formatDuree(indisponibiliteAutoriseeMinutes(a, 730))}</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
