import { useId, useState } from 'react';
import { formatNombre, formatPct, lireNombre } from '@/lib/dispo';
import { AFFIRMATIONS, bilanSli, corrigerAffirmations } from '@/lib/cas-sante';

type Verdict = 'exacte' | 'fausse';

/**
 * Vérifier un bilan avant de le publier : douze affirmations à juger exactes ou fausses, chacune
 * corrigée par son calcul, et un calculateur de SLI et de budget d'erreur.
 */
export default function VerificateurResultatsSante() {
  const [reponses, setReponses] = useState<Record<string, Verdict | ''>>({});
  const [verifie, setVerifie] = useState(false);
  const [echecs, setEchecs] = useState('2 940');
  const [total, setTotal] = useState('9 800 000');
  const [slo, setSlo] = useState('99,9');
  const id = useId();
  const correction = corrigerAffirmations(reponses);

  const e = lireNombre(echecs);
  const t = lireNombre(total);
  const o = lireNombre(slo) / 100;
  const calculValide = Number.isFinite(e) && Number.isFinite(t) && t > 0 && e >= 0 && e <= t && o > 0 && o < 1;
  const b = calculValide ? bilanSli(e, t, o) : null;

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🔎 Vérificateur : le bilan tient-il ses chiffres ?
      </p>
      <div className="outil-corps">
        <p className="outil-note">
          Avant de présenter un bilan à la direction ou à un auditeur, on refait chaque calcul. Jugez
          chaque affirmation, puis vérifiez.
        </p>
        <ol className="tri-liste">
          {AFFIRMATIONS.map((a, i) => {
            const d = correction.details[i];
            const etat = !verifie || d.reponse === '' ? '' : d.juste ? ' correct' : ' incorrect';
            return (
              <li key={a.id} className={`selection-element${etat}`}>
                <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
                  <legend className="tri-situation">{a.texte}</legend>
                  <div className="outil-ligne">
                    {(['exacte', 'fausse'] as const).map((v) => (
                      <label key={v}>
                        <input
                          type="radio"
                          name={`${id}-${a.id}`}
                          value={v}
                          checked={reponses[a.id] === v}
                          disabled={verifie}
                          onChange={() => setReponses({ ...reponses, [a.id]: v })}
                        />{' '}
                        {v === 'exacte' ? 'Exacte' : 'Fausse'}
                      </label>
                    ))}
                    {verifie && d.reponse !== '' && <span>{d.juste ? '✅' : '❌'}</span>}
                  </div>
                </fieldset>
                {verifie && (
                  <p className="selection-pourquoi">
                    <strong>{a.exacte ? 'Exacte' : 'Fausse'}.</strong> {a.calcul}
                  </p>
                )}
              </li>
            );
          })}
        </ol>
        <div aria-live="polite">
          {!verifie ? (
            <button
              type="button"
              className="outil-bouton"
              disabled={correction.repondues === 0}
              onClick={() => setVerifie(true)}
            >
              Vérifier ({correction.repondues} sur {correction.total} jugées)
            </button>
          ) : (
            <>
              <p className={`retour ${correction.justes === correction.total ? 'juste' : 'faux'}`}>
                {correction.justes} sur {correction.total} justes
                {correction.repondues < correction.total &&
                  ` (${correction.total - correction.repondues} sans réponse)`}
                .
              </p>
              <button
                type="button"
                className="outil-bouton"
                onClick={() => {
                  setVerifie(false);
                  setReponses({});
                }}
              >
                ↺ Recommencer
              </button>
            </>
          )}
        </div>

        <p className="outil-sous-titre">Refaire le calcul du SLI</p>
        <div className="outil-ligne">
          <label htmlFor={`${id}-echecs`}>Échecs</label>
          <input id={`${id}-echecs`} type="text" inputMode="decimal" size={10} value={echecs} onChange={(ev) => setEchecs(ev.target.value)} />
          <label htmlFor={`${id}-total`}>sur</label>
          <input id={`${id}-total`} type="text" inputMode="decimal" size={12} value={total} onChange={(ev) => setTotal(ev.target.value)} />
          <span>consultations ;</span>
          <label htmlFor={`${id}-slo`}>SLO</label>
          <input id={`${id}-slo`} type="text" inputMode="decimal" size={6} value={slo} onChange={(ev) => setSlo(ev.target.value)} />
          <span>%</span>
        </div>
        <div aria-live="polite">
          {b ? (
            <dl className="outil-resultats">
              <div>
                <dt>SLI mesuré</dt>
                <dd>{formatPct(b.sli)}</dd>
              </div>
              <div>
                <dt>Échecs autorisés sur la fenêtre</dt>
                <dd>{formatNombre(b.echecsAutorises, 0)}</dd>
              </div>
              <div className={b.partConsommee > 1 ? 'depasse' : 'tenu'}>
                <dt>Budget d’erreur consommé</dt>
                <dd>{formatNombre(b.partConsommee * 100, 1)} %</dd>
              </div>
              <div className={`politique politique-${b.politique.niveau}`}>
                <dt>Politique (chapitre 24)</dt>
                <dd>{b.politique.consigne}</dd>
              </div>
            </dl>
          ) : (
            <p className="retour faux">
              Il faut un total positif, un nombre d’échecs compris entre 0 et ce total, et un SLO entre 0 et 100 %.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
