import { useId, useState } from 'react';
import { allerRetourMinimalMs, ecrituresSequentiellesParSeconde, formatNombre, lireNombre } from '@/lib/dispo';

const SITES = [
  { libelle: 'Deux salles du même centre de données', km: 0.5 },
  { libelle: 'Deux zones d’une même région cloud (environ 50 km)', km: 50 },
  { libelle: 'Paris – Lyon', km: 390 },
  { libelle: 'Paris – Francfort', km: 480 },
  { libelle: 'Paris – Madrid', km: 1050 },
  { libelle: 'Paris – New York', km: 5800 },
];

/** Distance entre sites → délai minimal d'une écriture répliquée de façon synchrone. */
export default function CalculateurReplication() {
  const [km, setKm] = useState('480');
  const [locale, setLocale] = useState('2');
  const id = useId();
  const d = lireNombre(km);
  const l = lireNombre(locale);
  const valide = d >= 0 && l > 0;
  const rtt = valide ? allerRetourMinimalMs(d) : NaN;
  const sync = l + rtt;

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🌍 Calculateur : ce que coûte la distance à une écriture synchrone
      </p>
      <div className="outil-corps">
        <div className="outil-ligne" role="group" aria-label="Distances types">
          {SITES.map((s) => (
            <button
              key={s.km}
              type="button"
              className="outil-puce"
              aria-pressed={lireNombre(km) === s.km}
              onClick={() => setKm(String(s.km).replace('.', ','))}
            >
              {s.libelle}
            </button>
          ))}
        </div>
        <div className="outil-ligne">
          <label htmlFor={`${id}-km`}>Distance à vol d’oiseau</label>
          <input id={`${id}-km`} type="text" inputMode="decimal" size={6} value={km} onChange={(e) => setKm(e.target.value)} />
          <span>km</span>
          <label htmlFor={`${id}-loc`}>écriture locale</label>
          <input id={`${id}-loc`} type="text" inputMode="decimal" size={4} value={locale} onChange={(e) => setLocale(e.target.value)} />
          <span>ms</span>
        </div>
        <div aria-live="polite">
          {valide ? (
            <dl className="outil-resultats">
              <div>
                <dt>Aller-retour minimal</dt>
                <dd>{formatNombre(rtt, 1)} ms</dd>
              </div>
              <div>
                <dt>Écriture synchrone (au mieux)</dt>
                <dd>{formatNombre(sync, 1)} ms</dd>
              </div>
              <div>
                <dt>Écritures/s d’un client, asynchrone</dt>
                <dd>{formatNombre(ecrituresSequentiellesParSeconde(l), 0)}</dd>
              </div>
              <div>
                <dt>Écritures/s d’un client, synchrone</dt>
                <dd>{formatNombre(ecrituresSequentiellesParSeconde(sync), 0)}</dd>
              </div>
            </dl>
          ) : (
            <p className="retour faux">Distance positive ou nulle, écriture locale positive.</p>
          )}
        </div>
        <p className="outil-note">
          Limite physique : la lumière parcourt environ 200 km par milliseconde dans la fibre, et le
          câble est 30 % plus long que la ligne droite. Les équipements réseau ajoutent leur part : la
          réalité est toujours au-dessus de ces chiffres.
        </p>
      </div>
    </section>
  );
}
