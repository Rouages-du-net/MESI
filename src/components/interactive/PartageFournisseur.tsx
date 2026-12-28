import { useState } from 'react';
import { MODELES, PARTAGE, type Modele, type Qui } from '@/lib/organisation';
import { Outil, Puces } from './commun';

const LIB: Record<Qui, string> = { vous: '👤 Vous', fournisseur: '🏢 Fournisseur', contrat: '📄 À vérifier dans le contrat' };

/** Partage des tâches selon le type de service acheté. */
export default function PartageFournisseur() {
  const [m, setM] = useState<Modele>('iaas');
  return (
    <Outil titre="🤝 Qui fait quoi ?">
      <Puces legende="Vous utilisez :" choix={MODELES} valeur={m} choisir={setM} />
      <div aria-live="polite">
        <table className="outil-table">
          <caption>{MODELES.find((x) => x.cle === m)?.libelle}</caption>
          <thead><tr><th scope="col">Tâche</th><th scope="col">Qui s’en charge</th></tr></thead>
          <tbody>
            {PARTAGE.map((p) => (
              <tr key={p.tache}><th scope="row">{p.tache}</th><td>{LIB[p.qui[m]]}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </Outil>
  );
}
