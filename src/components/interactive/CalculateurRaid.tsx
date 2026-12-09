import { useId, useState } from 'react';
import { formatNombre, lireNombre } from '@/lib/dispo';
import { bilanRaid, dureeReconstructionH, probaPanneDisquePendant, probaUre, type NiveauRaid } from '@/lib/redondance';

const NIVEAUX: { niveau: NiveauRaid; libelle: string }[] = [
  { niveau: '0', libelle: 'RAID 0' },
  { niveau: '1', libelle: 'RAID 1' },
  { niveau: '5', libelle: 'RAID 5' },
  { niveau: '6', libelle: 'RAID 6' },
  { niveau: '10', libelle: 'RAID 10' },
];

const pct = (p: number) => (p < 0.001 ? '< 0,1 %' : `${formatNombre(p * 100, p < 0.1 ? 1 : 0)} %`);
const duree = (h: number) => (h < 48 ? `${formatNombre(h, 1)} h` : `${formatNombre(h / 24, 1)} jours`);

/** Capacité, pannes tolérées et risques pendant la reconstruction d'une grappe RAID. */
export default function CalculateurRaid() {
  const [niveau, setNiveau] = useState<NiveauRaid>('5');
  const [n, setN] = useState('4');
  const [taille, setTaille] = useState('12');
  const [debit, setDebit] = useState('100');
  const [ure, setUre] = useState('1e14');
  const [afr, setAfr] = useState('1,5');
  const id = useId();

  const nd = lireNombre(n);
  const t = lireNombre(taille);
  const d = lireNombre(debit);
  const taux = lireNombre(afr) / 100;
  const b = bilanRaid(niveau, nd, t);
  const saisiesOk = d > 0 && taux >= 0 && taux < 1;
  const reconstruction = dureeReconstructionH(t, d);
  // Pendant la reconstruction, quels disques peuvent encore tout faire perdre ?
  const disquesCritiques = niveau === '5' ? nd - 1 : niveau === '1' ? nd - 1 : niveau === '10' ? 1 : 0;
  const pUre = probaUre(b.aRelirePourReconstruire, Number(ure));
  const pPanne = probaPanneDisquePendant(disquesCritiques, reconstruction, taux);

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        💽 Calculateur : ce que protège une grappe RAID, et pendant combien de temps elle est fragile
      </p>
      <div className="outil-corps">
        <div className="outil-ligne" role="group" aria-label="Niveau de RAID">
          {NIVEAUX.map((x) => (
            <button key={x.niveau} type="button" className="outil-puce" aria-pressed={niveau === x.niveau} onClick={() => setNiveau(x.niveau)}>
              {x.libelle}
            </button>
          ))}
        </div>
        <div className="outil-ligne">
          <label htmlFor={`${id}-n`}>Disques</label>
          <input id={`${id}-n`} type="text" inputMode="numeric" size={3} value={n} onChange={(e) => setN(e.target.value)} />
          <label htmlFor={`${id}-t`}>de</label>
          <input id={`${id}-t`} type="text" inputMode="decimal" size={4} value={taille} onChange={(e) => setTaille(e.target.value)} />
          <span>To</span>
        </div>
        <div className="outil-ligne">
          <label htmlFor={`${id}-d`}>Vitesse de reconstruction</label>
          <input id={`${id}-d`} type="text" inputMode="decimal" size={5} value={debit} onChange={(e) => setDebit(e.target.value)} />
          <span>Mo/s</span>
          <label htmlFor={`${id}-afr`}>taux de panne annuel</label>
          <input id={`${id}-afr`} type="text" inputMode="decimal" size={4} value={afr} onChange={(e) => setAfr(e.target.value)} />
          <span>%</span>
          <label htmlFor={`${id}-ure`}>erreurs de lecture annoncées</label>
          <select id={`${id}-ure`} value={ure} onChange={(e) => setUre(e.target.value)}>
            <option value="1e14">1 pour 10^14 bits (grand public)</option>
            <option value="1e15">1 pour 10^15 bits (entreprise)</option>
          </select>
        </div>
        <div aria-live="polite">
          {!b.valide ? (
            <p className="retour faux">
              RAID {niveau} : au moins {b.disquesMin} disques{niveau === '10' ? ', en nombre pair' : ''}, et une taille positive.
            </p>
          ) : !saisiesOk ? (
            <p className="retour faux">Vitesse positive, taux de panne entre 0 et 100 %.</p>
          ) : (
            <>
              <dl className="outil-resultats">
                <div>
                  <dt>Capacité utile</dt>
                  <dd>
                    {formatNombre(b.capaciteUtile, 0)} To ({formatNombre((b.capaciteUtile / (nd * t)) * 100, 0)} %)
                  </dd>
                </div>
                <div className={b.pannesGaranties === 0 ? 'depasse' : ''}>
                  <dt>Pannes de disque supportées</dt>
                  <dd>
                    {b.pannesGaranties === b.pannesAuMieux
                      ? b.pannesGaranties
                      : `${b.pannesGaranties} garantie, jusqu'à ${b.pannesAuMieux} si elles touchent des miroirs différents`}
                  </dd>
                </div>
                {niveau !== '0' && (
                  <div>
                    <dt>Durée minimale de reconstruction d’un disque</dt>
                    <dd>{duree(reconstruction)}</dd>
                  </div>
                )}
              </dl>
              {niveau === '0' ? (
                <p className="retour faux">La moindre panne de disque fait perdre toute la grappe : il n’y a rien à reconstruire.</p>
              ) : (
                <table className="outil-table">
                  <caption>Pendant la reconstruction d’un disque</caption>
                  <tbody>
                    <tr>
                      <th scope="row">Données à relire sur les disques restants</th>
                      <td>{formatNombre(b.aRelirePourReconstruire, 0)} To</td>
                    </tr>
                    <tr>
                      <th scope="row">Probabilité d’au moins une erreur de lecture, au taux annoncé</th>
                      <td>
                        {pct(pUre)}
                        {niveau === '6'
                          ? ' : corrigée grâce à la seconde parité'
                          : nd > 2 && niveau === '1'
                            ? ' : corrigée par les autres miroirs'
                            : ' : le bloc touché est perdu'}
                      </td>
                    </tr>
                    <tr>
                      <th scope="row">Probabilité qu’une autre panne fasse tout perdre (pannes indépendantes)</th>
                      <td>
                        {niveau === '6' || (niveau === '1' && nd > 2)
                          ? 'Il reste une redondance : une seconde panne ne fait rien perdre'
                          : pct(pPanne)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              )}
            </>
          )}
        </div>
        <p className="outil-note">
          Durée minimale : en production, la reconstruction partage les disques avec l’activité et
          va souvent plusieurs fois moins vite. Le taux d’erreur de lecture des fiches techniques est
          un maximum garanti : les disques font en général mieux, d’où une probabilité à lire comme
          un majorant. Des disques du même lot, aussi usés, tombent plus souvent ensemble que ne le
          suppose le calcul.
        </p>
      </div>
    </section>
  );
}
