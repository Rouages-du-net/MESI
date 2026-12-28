import { useId, useState } from 'react';
import { evaluer32110, type Copie } from '@/lib/sauvegarde';

const SUPPORTS = ['Disque du serveur', 'Disque USB', 'NAS', 'Stockage objet', 'Bande', 'Appliance de sauvegarde'];
const LIEUX = ['Bureaux', 'Autre bâtiment', 'Autre région (nuage)', 'Coffre d’un prestataire'];

const SITUATIONS: { libelle: string; copies: Copie[] }[] = [
  {
    libelle: 'Le cabinet aujourd’hui',
    copies: [
      { nom: 'Production', support: 'Disque du serveur', lieu: 'Bureaux', immuable: false, memesComptesQueProduction: true, verifiee: true, production: true },
      { nom: 'Disque USB branché', support: 'Disque USB', lieu: 'Bureaux', immuable: false, memesComptesQueProduction: true, verifiee: false },
    ],
  },
  {
    libelle: 'NAS et stockage objet, sans verrouillage',
    copies: [
      { nom: 'Production', support: 'Disque du serveur', lieu: 'Bureaux', immuable: false, memesComptesQueProduction: true, verifiee: true, production: true },
      { nom: 'NAS', support: 'NAS', lieu: 'Bureaux', immuable: false, memesComptesQueProduction: true, verifiee: true },
      { nom: 'Stockage objet', support: 'Stockage objet', lieu: 'Autre région (nuage)', immuable: false, memesComptesQueProduction: true, verifiee: true },
    ],
  },
  {
    libelle: 'La stratégie proposée',
    copies: [
      { nom: 'Production', support: 'Disque du serveur', lieu: 'Bureaux', immuable: false, memesComptesQueProduction: true, verifiee: true, production: true },
      { nom: 'NAS dédié', support: 'NAS', lieu: 'Bureaux', immuable: false, memesComptesQueProduction: false, verifiee: true },
      { nom: 'Stockage objet verrouillé', support: 'Stockage objet', lieu: 'Autre région (nuage)', immuable: true, memesComptesQueProduction: false, verifiee: true },
    ],
  },
];

const nouvelleCopie = (n: number): Copie => ({
  nom: `Copie ${n}`,
  support: 'NAS',
  lieu: 'Bureaux',
  immuable: false,
  memesComptesQueProduction: true,
  verifiee: false,
});

/** Décrire ses copies, et voir quels chiffres de la règle 3-2-1-1-0 sont respectés. */
export default function Verificateur32110() {
  const [copies, setCopies] = useState<Copie[]>(SITUATIONS[0].copies);
  const id = useId();
  const criteres = evaluer32110(copies);
  const maj = (i: number, champ: Partial<Copie>) => setCopies(copies.map((c, k) => (k === i ? { ...c, ...champ } : c)));

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🧮 Vérificateur : la règle 3-2-1-1-0
      </p>
      <div className="outil-corps">
        <div className="outil-ligne" role="group" aria-label="Situations">
          {SITUATIONS.map((s) => (
            <button key={s.libelle} type="button" className="outil-puce" aria-pressed={s.copies === copies} onClick={() => setCopies(s.copies)}>
              {s.libelle}
            </button>
          ))}
        </div>
        <p className="outil-sous-titre">Les copies des données (la première est la production)</p>
        <ul className="copies">
          {copies.map((c, i) => (
            <li key={i} className="copie">
              <div className="outil-ligne">
                {c.production ? (
                  <strong>{c.nom}</strong>
                ) : (
                  <input type="text" aria-label={`Nom de la copie ${i}`} value={c.nom} size={22} onChange={(e) => maj(i, { nom: e.target.value })} />
                )}
                <select aria-label={`Support : ${c.nom}`} value={c.support} onChange={(e) => maj(i, { support: e.target.value })}>
                  {SUPPORTS.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
                <select aria-label={`Lieu : ${c.nom}`} value={c.lieu} onChange={(e) => maj(i, { lieu: e.target.value })}>
                  {LIEUX.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
                {!c.production && (
                  <button type="button" className="outil-bouton secondaire" onClick={() => setCopies(copies.filter((_, k) => k !== i))}>
                    <span aria-hidden="true">✕</span>
                    <span className="sr-only">Supprimer {c.nom}</span>
                  </button>
                )}
              </div>
              {!c.production && (
                <div className="outil-ligne copie-options" role="group" aria-label={`Propriétés : ${c.nom}`}>
                  <label>
                    <input type="checkbox" checked={!!c.horsLigne} onChange={(e) => maj(i, { horsLigne: e.target.checked })} /> hors ligne (débranchée)
                  </label>
                  <label>
                    <input type="checkbox" checked={c.immuable} onChange={(e) => maj(i, { immuable: e.target.checked })} /> immuable (verrouillée)
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      checked={!c.memesComptesQueProduction}
                      onChange={(e) => maj(i, { memesComptesQueProduction: !e.target.checked })}
                    />{' '}
                    comptes séparés de la production
                  </label>
                  <label>
                    <input type="checkbox" checked={c.verifiee} onChange={(e) => maj(i, { verifiee: e.target.checked })} /> restauration vérifiée
                  </label>
                </div>
              )}
            </li>
          ))}
        </ul>
        <div className="outil-ligne">
          <button type="button" className="outil-bouton" disabled={copies.length >= 6} onClick={() => setCopies([...copies, nouvelleCopie(copies.length)])}>
            Ajouter une copie
          </button>
        </div>
        <ul aria-live="polite">
          {criteres.map((k) => (
            <li key={k.code}>
              <span className={k.respecte ? 'critere-ok' : 'critere-ko'}>
                {k.respecte ? '✅' : '❌'} <strong>{k.libelle}</strong>
              </span>{' '}
              — {k.detail}
            </li>
          ))}
        </ul>
        <p className="outil-note">
          Une copie immuable ne compte que si les comptes de la production (ou de l’annuaire) ne
          peuvent pas lever son verrouillage. Une copie hors ligne, débranchée ou éjectée, échappe à
          tous les comptes. Ces règles sont des repères, pas une norme.
        </p>
      </div>
    </section>
  );
}
