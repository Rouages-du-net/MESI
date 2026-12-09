import { useId, useState } from 'react';
import { formatNombre, lireNombre } from '@/lib/dispo';
import { OPTIONS, bilanOption } from '@/lib/cas-banque';

const oui = <span className="critere-ok">✓ oui</span>;
const non = <span className="critere-ko">✗ non</span>;

/** Les options d'architecture de la base de tenue de comptes : latence de validation et RPO. */
export default function ComparateurArchitectures() {
  const [distance, setDistance] = useState('450');
  const [locale, setLocale] = useState('1');
  const [degradation, setDegradation] = useState('20');
  const [lot, setLot] = useState('10000');
  const id = useId();

  const p = {
    distanceBKm: lireNombre(distance),
    ecritureLocaleMs: lireNombre(locale),
    degradationMs: lireNombre(degradation),
    lot: lireNombre(lot),
  };
  const valide =
    p.distanceBKm >= 0 && p.ecritureLocaleMs >= 0 && p.degradationMs >= 0 && Number.isInteger(p.lot) && p.lot > 0;
  const bilans = valide ? OPTIONS.map((o) => bilanOption(o, p)) : [];
  const ms = (x: number) => (Number.isFinite(x) ? `${formatNombre(x, 2)} ms` : 'bloquée');
  const s = (x: number) => (Number.isFinite(x) ? `${formatNombre(x, 1)} s` : '—');

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🏦 Comparateur : quatre façons de répliquer les comptes
      </p>
      <div className="outil-corps">
        <div className="outil-ligne">
          <label htmlFor={`${id}-d`}>Distance A1 – région B</label>
          <input id={`${id}-d`} type="text" inputMode="decimal" size={5} value={distance} onChange={(e) => setDistance(e.target.value)} />
          <span>km</span>
          <label htmlFor={`${id}-l`}>écriture locale</label>
          <input id={`${id}-l`} type="text" inputMode="decimal" size={4} value={locale} onChange={(e) => setLocale(e.target.value)} />
          <span>ms</span>
        </div>
        <div className="outil-ligne">
          <label htmlFor={`${id}-g`}>Lien vers B dégradé : aller-retour allongé de</label>
          <input id={`${id}-g`} type="text" inputMode="decimal" size={4} value={degradation} onChange={(e) => setDegradation(e.target.value)} />
          <span>ms</span>
          <label htmlFor={`${id}-n`}>traitement de</label>
          <input id={`${id}-n`} type="text" inputMode="numeric" size={7} value={lot} onChange={(e) => setLot(e.target.value)} />
          <span>écritures confirmées une à une</span>
        </div>
        <div aria-live="polite">
          {!valide ? (
            <p className="retour faux">Distances et délais positifs ou nuls ; un nombre entier d’écritures, au moins 1.</p>
          ) : (
            <table className="outil-table">
              <caption>Primaire (ou meneur) en A1 ; sites A2 à 25 km, A3 à 35 km, C1 à 700 km</caption>
              <thead>
                <tr>
                  <th scope="col">Option</th>
                  <th scope="col">Validation d’une écriture</th>
                  <th scope="col">Lien vers B dégradé</th>
                  <th scope="col">Traitement par lot</th>
                  <th scope="col">RPO nul si A1 détruit</th>
                  <th scope="col">RPO nul si la région A est détruite</th>
                </tr>
              </thead>
              <tbody>
                {bilans.map((b) => (
                  <tr key={b.option.id}>
                    <th scope="row">{b.option.libelle}</th>
                    <td>{ms(b.validationMs)}</td>
                    <td>{ms(b.validationDegradeeMs)}</td>
                    <td>{s(b.lotS)}</td>
                    <td>{b.rpoNulSite ? oui : non}</td>
                    <td>{b.rpoNulRegion ? oui : non}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <details>
          <summary>Lien vers B coupé, région A détruite : ce qui se passe pour chaque option</summary>
          <table className="outil-table">
            <thead>
              <tr>
                <th scope="col">Option</th>
                <th scope="col">Lien vers B coupé</th>
                <th scope="col">Région A détruite</th>
              </tr>
            </thead>
            <tbody>
              {OPTIONS.map((o) => (
                <tr key={o.id}>
                  <th scope="row">{o.id === 'C5' ? 'C′' : o.id.charAt(0)}</th>
                  <td>{o.siLienBCoupe}</td>
                  <td>{o.repriseRegionA}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
        <p className="outil-note">
          Délais minimaux imposés par la physique (lumière dans la fibre, tracé 30 % plus long que la ligne
          droite, fonction du chapitre 21) ; les équipements réseau et l’écriture sur le disque de la réplique
          s’y ajoutent. « RPO nul » signifie ici : toute écriture confirmée a au moins une copie hors de la zone
          détruite, quelles que soient les répliques qui l’ont confirmée. La région C n’existe pas dans le cas :
          elle montre ce qu’exigerait une bascule régionale automatique.
        </p>
      </div>
    </section>
  );
}
