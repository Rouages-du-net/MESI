import { useId, useState } from 'react';
import { cycleCertificat } from '@/lib/referentiels';
import { ajouterMois, formatDate, lireDate } from '@/lib/rgpd';

/** Dates clés d'un certificat ISO/IEC 27001 à partir de sa délivrance. */
export default function CycleCertification() {
  const [saisie, setSaisie] = useState('2027-03-01');
  const id = useId();
  const t = lireDate(saisie);
  const c = Number.isNaN(t) ? null : cycleCertificat(t);

  return (
    <section className="outil not-content" aria-labelledby={`${id}-titre`}>
      <p className="outil-titre" id={`${id}-titre`}>
        🗓️ La vie d’un certificat
      </p>
      <div className="outil-corps">
        <div className="outil-ligne">
          <label htmlFor={`${id}-d`}>Certificat délivré le</label>
          <input id={`${id}-d`} type="date" value={saisie} onChange={(e) => setSaisie(e.target.value)} />
        </div>
        <div aria-live="polite">
          {c ? (
            <dl className="outil-resultats">
              <div>
                <dt>1er audit de surveillance, avant le</dt>
                <dd>{formatDate(c.surveillance1)}</dd>
              </div>
              <div>
                <dt>2e audit de surveillance, avant le</dt>
                <dd>{formatDate(c.surveillance2)}</dd>
              </div>
              <div>
                <dt>Lancer le renouvellement vers le</dt>
                <dd>{formatDate(ajouterMois(c.expiration, -6))}</dd>
                <dd className="outil-motif">Conseil : six mois, pour corriger les écarts à temps.</dd>
              </div>
              <div>
                <dt>Expiration du certificat</dt>
                <dd>{formatDate(c.expiration)}</dd>
              </div>
            </dl>
          ) : (
            <p className="retour faux">Indiquez une date.</p>
          )}
        </div>
        <p className="outil-note">Dates repères. L’organisme de certification fixe le calendrier exact.</p>
      </div>
    </section>
  );
}
