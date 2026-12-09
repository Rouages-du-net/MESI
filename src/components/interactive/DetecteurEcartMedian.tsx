import { useId, useState } from 'react';
import { ANOMALIE_PANNE, ANOMALIE_ROBOT, ecartsMedian, horsSeuilFixe, traficEssai } from '@/lib/alertes';
import { formatNombre } from '@/lib/dispo';

const SERIE = traficEssai();
const ANOMALIES = [ANOMALIE_ROBOT.horodatage, ANOMALIE_PANNE.horodatage];
const JOURS_AFFICHES = 4;

const LARGEUR = 640;
const HAUTEUR = 220;
const MARGE = { gauche: 48, droite: 12, haut: 12, bas: 30 };

const libelle = (h: string) => `${h.slice(8, 10)}/${h.slice(5, 7)} ${h.slice(11, 13)} h`;

/** Seuil fixe contre écart à la médiane des mêmes heures, sur 15 jours de trafic horaire. */
export default function DetecteurEcartMedian() {
  const [bas, setBas] = useState(100);
  const [haut, setHaut] = useState(1000);
  const [seuil, setSeuil] = useState(4);
  const id = useId();

  const fixe = horsSeuilFixe(SERIE, bas, haut);
  const median = ecartsMedian(SERIE, seuil);
  const trouvees = (liste: { horodatage: string }[]) => ANOMALIES.filter((a) => liste.some((p) => p.horodatage === a)).length;

  const debut = SERIE.length - JOURS_AFFICHES * 24;
  const visibles = SERIE.slice(debut);
  const x = (i: number) => MARGE.gauche + ((i - debut) / (visibles.length - 1)) * (LARGEUR - MARGE.gauche - MARGE.droite);
  const y = (v: number) => HAUTEUR - MARGE.bas - (v / 1200) * (HAUTEUR - MARGE.haut - MARGE.bas);
  const courbe = visibles.map((p, k) => `${k ? 'L' : 'M'}${x(debut + k).toFixed(1)},${y(p.valeur).toFixed(1)}`).join(' ');

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🔍 Détecteur : seuil fixe ou écart à la médiane ?
      </p>
      <div className="outil-corps">
        <div className="outil-curseur">
          <label htmlFor={`${id}-bas`}>
            Seuil fixe bas : alerte sous <strong>{bas}</strong> requêtes par heure
          </label>
          <input id={`${id}-bas`} type="range" min={0} max={400} step={10} value={bas} onChange={(e) => setBas(Number(e.target.value))} />
        </div>
        <div className="outil-curseur">
          <label htmlFor={`${id}-haut`}>
            Seuil fixe haut : alerte au-dessus de <strong>{haut}</strong> requêtes par heure
          </label>
          <input id={`${id}-haut`} type="range" min={500} max={1200} step={10} value={haut} onChange={(e) => setHaut(Number(e.target.value))} />
        </div>
        <div className="outil-curseur">
          <label htmlFor={`${id}-seuil`}>
            Écart à la médiane : alerte à partir de <strong>{formatNombre(seuil, 1)}</strong> MAD
          </label>
          <input id={`${id}-seuil`} type="range" min={1} max={12} step={0.5} value={seuil} onChange={(e) => setSeuil(Number(e.target.value))} />
        </div>
        <svg
          className="outil-graphe"
          viewBox={`0 0 ${LARGEUR} ${HAUTEUR}`}
          role="img"
          aria-label={`Trafic horaire des ${JOURS_AFFICHES} derniers jours, avec les heures signalées par chaque méthode. Le détail est dans le tableau qui suit.`}
        >
          {[0, 400, 800, 1200].map((v) => (
            <g key={v}>
              <line x1={MARGE.gauche} x2={LARGEUR - MARGE.droite} y1={y(v)} y2={y(v)} className={v === 0 ? 'axe-zero' : 'grille'} />
              <text x={MARGE.gauche - 6} y={y(v) + 5} textAnchor="end">
                {v}
              </text>
            </g>
          ))}
          {[0, 1, 2, 3].map((j) => (
            <text key={j} x={x(debut + j * 24 + 12)} y={HAUTEUR - 8} textAnchor="middle">
              {libelle(SERIE[debut + j * 24].horodatage).slice(0, 5)}
            </text>
          ))}
          <line x1={MARGE.gauche} x2={LARGEUR - MARGE.droite} y1={y(bas)} y2={y(bas)} className="ideal" />
          <line x1={MARGE.gauche} x2={LARGEUR - MARGE.droite} y1={y(haut)} y2={y(haut)} className="ideal" />
          <path d={courbe} className="courbe" />
          {fixe
            .filter((p) => p.index >= debut)
            .map((p) => (
              <rect key={`f${p.index}`} x={x(p.index) - 5} y={y(p.valeur) - 5} width={10} height={10} style={{ fill: 'none', stroke: 'var(--sl-color-orange)', strokeWidth: 2 }} />
            ))}
          {median
            .filter((p) => p.index >= debut)
            .map((p) => (
              <circle key={`m${p.index}`} cx={x(p.index)} cy={y(p.valeur)} r={7} style={{ fill: 'none', stroke: 'var(--sl-color-red)', strokeWidth: 2.5 }} />
            ))}
        </svg>
        <p className="outil-note">
          Tirets : seuils fixes. Carrés : heures signalées par le seuil fixe. Cercles : heures
          signalées par l’écart à la médiane. Seuls les {JOURS_AFFICHES} derniers jours sont tracés ;
          les comptes portent sur les 15 jours.
        </p>
        <dl className="outil-resultats" aria-live="polite">
          <div className={trouvees(fixe) < 2 ? 'depasse' : 'tenu'}>
            <dt>Seuil fixe</dt>
            <dd>
              {fixe.length} alerte{fixe.length > 1 ? 's' : ''}, anomalies trouvées : {trouvees(fixe)} sur 2
            </dd>
          </div>
          <div className={trouvees(median) < 2 || median.length > 2 ? 'depasse' : 'tenu'}>
            <dt>Écart à la médiane</dt>
            <dd>
              {median.length} alerte{median.length > 1 ? 's' : ''}, anomalies trouvées : {trouvees(median)} sur 2
            </dd>
          </div>
        </dl>
        <table className="outil-table">
          <caption>Heures signalées par l’écart à la médiane (7 jours de référence)</caption>
          <thead>
            <tr>
              <th scope="col">Heure</th>
              <th scope="col">Valeur</th>
              <th scope="col">Médiane des 7 jours</th>
              <th scope="col">Score</th>
            </tr>
          </thead>
          <tbody>
            {median.slice(0, 12).map((e) => (
              <tr key={e.index} className={ANOMALIES.includes(e.horodatage) ? '' : 'maillon-faible'}>
                <th scope="row">{libelle(e.horodatage)}</th>
                <td>{e.valeur}</td>
                <td>{formatNombre(e.mediane, 0)}</td>
                <td>
                  {e.score > 0 ? '+' : '−'}
                  {formatNombre(Math.abs(e.score), 1)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {median.length > 12 && <p className="outil-note">… et {median.length - 12} autres.</p>}
        <p className="outil-note">
          Lignes surlignées : fausses alertes. Les deux anomalies du jeu d’essai sont un robot à 3 h le
          15 février (420 requêtes) et une panne à 14 h le 16 (410 requêtes).
        </p>
      </div>
    </section>
  );
}
