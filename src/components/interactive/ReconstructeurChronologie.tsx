import { useId, useState } from 'react';
import { formatDuree } from '@/lib/dispo';
import {
  LIBELLES_JALONS,
  SCENARIOS_CHRONOLOGIE,
  dureesCles,
  fusionner,
  heureParis,
  heureUtc,
  libelleDecalageParis,
  type DureesCles,
} from '@/lib/retex';

const LIGNES_DUREES: { cle: keyof DureesCles; libelle: string }[] = [
  { cle: 'changementAvantImpact', libelle: 'Changement suspect → début de l’impact' },
  { cle: 'premierSignal', libelle: 'Début → premier signal (client ou alerte)' },
  { cle: 'detection', libelle: 'Début → détection par la supervision' },
  { cle: 'priseEnCharge', libelle: 'Détection → prise en charge' },
  { cle: 'attenuation', libelle: 'Début → première atténuation' },
  { cle: 'retablissement', libelle: 'Début → rétablissement (durée de l’incident)' },
];

/** Fusionne des sources horodatées dans des fuseaux différents et calcule les durées clés. */
export default function ReconstructeurChronologie() {
  const [scenario, setScenario] = useState(0);
  const [mode, setMode] = useState<'naif' | 'utc'>('naif');
  const id = useId();

  const { sources } = SCENARIOS_CHRONOLOGIE[scenario];
  const evenements = fusionner(sources, mode);
  const d = dureesCles(evenements);
  const justes = dureesCles(fusionner(sources, 'utc'));
  const fmt = (m: number | null) => (m === null ? '—' : formatDuree(m));

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🕰️ Reconstructeur : une chronologie à partir de sources dans des fuseaux différents
      </p>
      <div className="outil-corps">
        <div className="outil-ligne" role="group" aria-label="Scénario">
          {SCENARIOS_CHRONOLOGIE.map((s, i) => (
            <button key={s.cle} type="button" className="outil-puce" aria-pressed={scenario === i} onClick={() => setScenario(i)}>
              {s.libelle}
            </button>
          ))}
        </div>

        <table className="outil-table">
          <caption>Les sources et leur fuseau</caption>
          <thead>
            <tr>
              <th scope="col">Source</th>
              <th scope="col">Fuseau déclaré</th>
              <th scope="col">Exemple d’horodatage brut</th>
            </tr>
          </thead>
          <tbody>
            {sources.map((s) => (
              <tr key={s.nom}>
                <th scope="row">{s.nom}</th>
                <td>{s.fuseau === 'UTC' ? 'UTC' : 'heure de Paris'}</td>
                <td>
                  <code>{s.evenements[0].horodatage}</code>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="outil-ligne" role="group" aria-label="Mode de fusion">
          <button type="button" className="outil-puce" aria-pressed={mode === 'naif'} onClick={() => setMode('naif')}>
            Fusion naïve : trier sur l’heure écrite
          </button>
          <button type="button" className="outil-puce" aria-pressed={mode === 'utc'} onClick={() => setMode('utc')}>
            Fusion correcte : tout convertir en UTC
          </button>
        </div>

        <div aria-live="polite">
          <table className="outil-table">
            <caption>
              {mode === 'naif'
                ? 'Chronologie triée sur l’heure écrite (fausse)'
                : 'Chronologie triée en UTC, affichée aussi en heure de Paris'}
            </caption>
            <thead>
              <tr>
                <th scope="col">{mode === 'naif' ? 'Heure écrite' : 'UTC'}</th>
                {mode === 'utc' && <th scope="col">Paris</th>}
                <th scope="col">Source</th>
                <th scope="col">Événement</th>
                <th scope="col">Jalon</th>
              </tr>
            </thead>
            <tbody>
              {evenements.map((e, i) => (
                <tr key={i} className={e.probleme ? 'maillon-faible' : undefined}>
                  <td className="avec-unite">{e.instant === null ? '?' : heureUtc(e.instant)}</td>
                  {mode === 'utc' && (
                    <td className="avec-unite">
                      {e.instant === null ? '?' : `${heureParis(e.instant)} (${libelleDecalageParis(e.instant)})`}
                    </td>
                  )}
                  <td>
                    {e.source}
                    {e.cote === 'equipe' ? ' 👥' : ' ⚙️'}
                  </td>
                  <td>
                    {e.texte}
                    {e.probleme && (
                      <>
                        {' '}
                        <span className="badge-faible">⚠️ {e.probleme}</span>
                      </>
                    )}
                  </td>
                  <td>{e.jalon ? LIBELLES_JALONS[e.jalon] : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <table className="outil-table">
            <caption>Durées clés</caption>
            <thead>
              <tr>
                <th scope="col">Mesure</th>
                <th scope="col">Avec cette fusion</th>
                {mode === 'naif' && <th scope="col">Valeur juste</th>}
              </tr>
            </thead>
            <tbody>
              {LIGNES_DUREES.map((l) => {
                const faux = mode === 'naif' && d[l.cle] !== justes[l.cle];
                return (
                  <tr key={l.cle} className={faux ? 'maillon-faible' : undefined}>
                    <th scope="row">{l.libelle}</th>
                    <td className="avec-unite">
                      {fmt(d[l.cle])}
                      {faux && ' ❌'}
                    </td>
                    {mode === 'naif' && <td className="avec-unite">{fmt(justes[l.cle])}</td>}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="outil-note">
          ⚙️ ce que faisait le système, 👥 ce que les personnes savaient et faisaient. Heure d’été
          en Europe : du dernier dimanche de mars au dernier dimanche d’octobre, avec changement à
          01:00 UTC. Un horodatage qui porte son décalage (<code>Z</code>, <code>+01:00</code>) se
          convertit sans ambiguïté ; une heure locale « nue » dépend du fuseau de la source, et
          certaines n’existent pas (ou existent deux fois) les nuits de changement d’heure.
        </p>
      </div>
    </section>
  );
}
