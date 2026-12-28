import { useState } from 'react';
import { classer, type Reponses } from '@/lib/introduction';
import { Outil, Puces } from './commun';

/** Arbre de décision : quel type de maintenance ? */
export default function ArbreMaintenance() {
  const [r, setR] = useState<Reponses>({});
  const resultat = classer(r);
  return (
    <Outil titre="🧭 Quel type de maintenance ?">
      <p className="outil-note">Pensez à une intervention récente et répondez.</p>
      <Puces
        legende="Une panne ou un défaut est-il constaté ?"
        choix={[{ cle: 'oui', libelle: 'Oui' }, { cle: 'non', libelle: 'Non' }]}
        valeur={r.panne === undefined ? undefined : r.panne ? 'oui' : 'non'}
        choisir={(v) => setR({ panne: v === 'oui' })}
      />
      {r.panne === true && (
        <Puces
          legende="Que cherchez-vous à faire ?"
          choix={[{ cle: 'retablir', libelle: 'Rétablir, provisoirement' }, { cle: 'cause', libelle: 'Supprimer la cause' }]}
          valeur={r.provisoire === undefined ? undefined : r.provisoire ? 'retablir' : 'cause'}
          choisir={(v) => setR({ ...r, provisoire: v === 'retablir' })}
        />
      )}
      {r.panne === false && (
        <Puces
          legende="Pourquoi intervenir ?"
          choix={[
            { cle: 'risque' as const, libelle: 'Réduire le risque de panne' },
            { cle: 'environnement' as const, libelle: 'L’environnement change' },
            { cle: 'ameliorer' as const, libelle: 'Ajouter ou améliorer' },
          ]}
          valeur={r.raison}
          choisir={(raison) => setR({ ...r, raison })}
        />
      )}
      <div aria-live="polite">
        {resultat && (
          <p className="retour juste">
            <strong>{resultat.type}.</strong> {resultat.detail}
          </p>
        )}
      </div>
    </Outil>
  );
}
