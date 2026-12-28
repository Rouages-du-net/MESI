import { useState } from 'react';
import { formatNombre } from '@/lib/dispo';
import { exposition } from '@/lib/operations';
import { CHAMPS_INVALIDES, Champs, Outil, lireChamps } from './commun';

/** Jours passés sous attaque possible avant l'installation du correctif. */
export default function FenetreExposition() {
  const [v, setV] = useState({ attaques: '14', a: '14', b: '39' });
  const n = lireChamps(v);
  const phrase = (nom: string, x: number) => {
    const e = exposition(n!.attaques, x);
    return e === 0 ? `${nom} a corrigé avant les attaques.` : `${nom} est restée exposée ${formatNombre(e, 0)} jour${e > 1 ? 's' : ''} aux attaques.`;
  };
  return (
    <Outil titre="🪟 La course entre le correctif et l’attaque">
      <Champs legende="Jours comptés depuis la publication du correctif" valeurs={v} changer={setV} champs={[
        { cle: 'attaques', libelle: 'Premières attaques', unite: 'jours' },
        { cle: 'a', libelle: 'Installation chez A', unite: 'jours' },
        { cle: 'b', libelle: 'Installation chez B', unite: 'jours' },
      ]} />
      <div aria-live="polite">
        {n ? [['A', n.a], ['B', n.b]].map(([nom, x]) => (
          <p key={nom} className={`retour ${exposition(n.attaques, x as number) ? 'faux' : 'juste'}`}>{phrase(`L’entreprise ${nom}`, x as number)}</p>
        )) : <p className="retour faux">{CHAMPS_INVALIDES}</p>}
      </div>
    </Outil>
  );
}
