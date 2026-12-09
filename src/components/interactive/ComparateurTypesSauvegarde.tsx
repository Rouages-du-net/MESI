import { useId, useState } from 'react';
import { formatNombre, lireNombre } from '@/lib/dispo';
import { bilanType, type TypeSauvegarde } from '@/lib/sauvegarde';

const TYPES: { type: TypeSauvegarde; libelle: string }[] = [
  { type: 'complete', libelle: 'Complète chaque jour' },
  { type: 'incrementale', libelle: 'Complète + incrémentales' },
  { type: 'differentielle', libelle: 'Complète + différentielles' },
];

const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];

const go = (x: number) => (x >= 1000 ? `${formatNombre(x / 1000, 2)} To` : `${formatNombre(x, x < 10 ? 1 : 0)} Go`);

/** Complète, incrémentale ou différentielle : volume copié, stocké, et à relire pour restaurer. */
export default function ComparateurTypesSauvegarde() {
  const [volume, setVolume] = useState('800');
  const [changement, setChangement] = useState('2');
  const [jour, setJour] = useState(4);
  const id = useId();
  const v = lireNombre(volume);
  const c = lireNombre(changement);
  const valide = v > 0 && c >= 0;
  const bilans = valide ? TYPES.map((t) => ({ ...t, b: bilanType(t.type, v, c, jour) })) : [];

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🗂️ Comparateur : complète, incrémentale ou différentielle
      </p>
      <div className="outil-corps">
        <div className="outil-ligne">
          <label htmlFor={`${id}-v`}>Données à protéger</label>
          <input id={`${id}-v`} type="text" inputMode="decimal" size={6} value={volume} onChange={(e) => setVolume(e.target.value)} />
          <span>Go</span>
          <label htmlFor={`${id}-c`}>modifiées par jour</label>
          <input id={`${id}-c`} type="text" inputMode="decimal" size={5} value={changement} onChange={(e) => setChangement(e.target.value)} />
          <span>Go</span>
        </div>
        <div className="outil-curseur">
          <label htmlFor={`${id}-j`}>
            Complète le dimanche ; on restaure l’état du <strong>{JOURS[jour]}</strong>
          </label>
          <input id={`${id}-j`} type="range" min={0} max={6} step={1} value={jour} onChange={(e) => setJour(Number(e.target.value))} />
        </div>
        <div aria-live="polite">
          {valide ? (
            <table className="outil-table">
              <caption className="sr-only">Comparaison des trois types de sauvegarde</caption>
              <thead>
                <tr>
                  <th scope="col">Type</th>
                  <th scope="col">Copié le {JOURS[jour]}</th>
                  <th scope="col">Stocké depuis dimanche</th>
                  <th scope="col">Jeux à relire</th>
                  <th scope="col">Volume à relire</th>
                </tr>
              </thead>
              <tbody>
                {bilans.map(({ type, libelle, b }) => (
                  <tr key={type}>
                    <th scope="row">{libelle}</th>
                    <td>{go(b.copieLeJour)}</td>
                    <td>{go(b.stockeCycle)}</td>
                    <td>{b.jeuxARestaurer}</td>
                    <td>{go(b.volumeARestaurer)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="retour faux">Volume positif, modification quotidienne positive ou nulle.</p>
          )}
        </div>
        <p className="outil-note">
          Pire cas : chaque jour modifie des données différentes de la veille. Si ce sont toujours
          les mêmes fichiers, les différentielles restent petites. Avec une incrémentale, un seul jeu
          illisible dans la chaîne empêche de restaurer les jours suivants. Les outils à
          dédoublonnage (restic, Borg…) stockent comme une incrémentale et restaurent comme une
          complète.
        </p>
      </div>
    </section>
  );
}
