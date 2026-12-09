// Vérifie les calculs du chapitre 31 (cas : une banque en ligne) et chaque valeur chiffrée citée
// dans ses pages.
// Lancer : node --test tests/cas-banque.test.ts (Node ≥ 22.18 exécute le TypeScript sans compilation).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CAS,
  INCIDENT_CARTE,
  INCIDENT_SAMEDI,
  OPTIONS,
  REGION_A,
  SITE_A1,
  SCENARIOS,
  attenteConfirmationsMs,
  bilanOption,
  classerIncident,
  dureeLotS,
  echeancesDora,
  estJourOuvrable,
  etape,
  executerTout,
  joursFeries,
  majoriteSurvit,
  midiJourOuvrableSuivant,
  paques,
  parSeconde,
  partDuBudgetPct,
  rpoNulGaranti,
  rttDepuisA1,
  seuilsAtteints,
  sommeSoldes,
  trouverOption,
  trouverScenario,
  verdict,
  type Lieu,
} from '../src/lib/cas-banque.ts';
import { budgetMinutes, indisponibiliteAutoriseeMinutes, HEURES_ANNEE } from '../src/lib/dispo.ts';

const proche = (a: number, b: number, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps, `${a} ≠ ${b}`);
const d = (j: number, mo: number, h: number, mi: number, a = 2026) => Date.UTC(a, mo - 1, j, h, mi);
const H = 3_600_000;
const jourSemaine = (t: number) => new Date(t).getUTCDay(); // 0 = dimanche

// ---------------------------------------------------------------------------
// Page 1 : le contexte
// ---------------------------------------------------------------------------

test('volumes : 1,2 million de virements par mois, soit 40 000 par jour et 0,46 par seconde', () => {
  assert.equal(CAS.virementsInstantanesParMois / 30, 40_000);
  proche(parSeconde(CAS.virementsInstantanesParMois), 0.463, 0.001);
});

test('450 km : aller-retour minimal de 5,85 ms ; 10 000 écritures une à une perdent 58,5 s', () => {
  proche(rttDepuisA1('B1'), 5.85);
  proche(dureeLotS(10_000, rttDepuisA1('B1')), 58.5);
});

test('sites de la région A : 0,325 ms (25 km) et 0,455 ms (35 km) ; 20 à 40 km : 0,26 à 0,52 ms', () => {
  proche(rttDepuisA1('A2'), 0.325);
  proche(rttDepuisA1('A3'), 0.455);
  proche(rttDepuisA1('A1'), 0);
});

// ---------------------------------------------------------------------------
// Page 2 : l'architecture cible
// ---------------------------------------------------------------------------

const P = { distanceBKm: 450, ecritureLocaleMs: 1, degradationMs: 20, lot: 10_000 };

test('option A : validation en 1,325 ms, RPO nul pour un site, pas pour la région', () => {
  const b = bilanOption(trouverOption('A'), P);
  proche(b.validationMs, 1.325);
  proche(b.validationDegradeeMs, 1.325);
  proche(b.lotS, 13.25);
  assert.equal(b.rpoNulSite, true);
  assert.equal(b.rpoNulRegion, false);
});

test('option B : validation en 6,85 ms (26,85 ms si le lien vers B se dégrade de 20 ms), RPO nul partout', () => {
  const b = bilanOption(trouverOption('B'), P);
  proche(b.validationMs, 6.85);
  proche(b.validationDegradeeMs, 26.85);
  proche(b.lotS, 68.5);
  assert.equal(b.rpoNulSite, true);
  assert.equal(b.rpoNulRegion, true);
});

test('option B, lien vers B coupé : FIRST 2 se rabat sur A2 et A3, le RPO régional n’est plus nul', () => {
  const o = trouverOption('B');
  const sansB = (l: Lieu) => !l.startsWith('B');
  proche(attenteConfirmationsMs(o.regle, (l) => rttDepuisA1(l), sansB), 0.455);
});

test('option C (3 copies dans la région A) : rapide, mais la perte de la région emporte tout', () => {
  const b = bilanOption(trouverOption('C3'), P);
  proche(b.validationMs, 1.325);
  assert.equal(b.rpoNulSite, true);
  assert.equal(b.rpoNulRegion, false);
  assert.equal(majoriteSurvit(trouverOption('C3').regle, SITE_A1), true);
  assert.equal(majoriteSurvit(trouverOption('C3').regle, REGION_A), false);
});

test('option C′ (5 copies sur trois régions) : chaque écriture paie l’aller-retour vers B, mais survit à la région A', () => {
  const o = trouverOption('C5');
  const b = bilanOption(o, P);
  proche(b.validationMs, 6.85);
  // Lien vers B dégradé de 20 ms : C1 (700 km, 9,1 ms) prend le relais
  proche(rttDepuisA1('C1'), 9.1);
  proche(b.validationDegradeeMs, 10.1);
  assert.equal(b.rpoNulRegion, true);
  assert.equal(majoriteSurvit(o.regle, REGION_A), true);
  // Lien vers B coupé : A2 et C1
  proche(attenteConfirmationsMs(o.regle, (l) => rttDepuisA1(l), (l) => !l.startsWith('B')), 9.1);
});

test('avec deux régions seulement, la région qui détient la majorité emporte tout', () => {
  const deuxRegions = { type: 'majorite' as const, votants: ['A1', 'A2', 'A3', 'B1', 'B2'] as Lieu[] };
  assert.equal(majoriteSurvit(deuxRegions, REGION_A), false);
  assert.equal(rpoNulGaranti(deuxRegions, REGION_A), false);
});

test('les quatre options sont décrites', () => {
  assert.deepEqual(
    OPTIONS.map((o) => o.id),
    ['A', 'B', 'C3', 'C5'],
  );
});

test('budget d’erreur : 99,95 % sur 28 jours = 20,16 min ; une bascule de 52 min en consomme 258 %', () => {
  proche(budgetMinutes(CAS.objectifApi, CAS.fenetreJours), 20.16);
  proche(partDuBudgetPct(52, 0.9995, 28), 257.94, 0.01);
});

test('sur un an : 99,95 % = 262,8 min ; 99,99 % = 52,56 min, dont 52 min de bascule = 98,9 %', () => {
  proche(indisponibiliteAutoriseeMinutes(0.9995, HEURES_ANNEE), 262.8);
  proche(indisponibiliteAutoriseeMinutes(0.9999, HEURES_ANNEE), 52.56);
  proche(partDuBudgetPct(52, 0.9999, 365), 98.93, 0.01);
  // Le livre écrivait « 57 % par une bascule de 30 minutes » : 30 min ne correspond à rien de mesuré.
  proche(partDuBudgetPct(30, 0.9999, 365), 57.08, 0.01);
});

// ---------------------------------------------------------------------------
// Pages 3 et 4 : le virement
// ---------------------------------------------------------------------------

function jouer(scenario: string, version: string) {
  const v = trouverScenario(scenario).versions.find((x) => x.id === version)!;
  const initial = v.creer();
  const fin = executerTout(initial);
  return { initial, fin, verdict: verdict(initial, fin) };
}

test('double envoi sans clé : deux virements, 60 € débités', () => {
  const { verdict: v } = jouer('double-envoi', 'sans-cle');
  assert.equal(v.virementsEnregistres, 2);
  assert.equal(v.debitCompte1, 60);
  assert.equal(v.sommeApres, v.sommeAvant);
});

test('double envoi avec la fonction du livre : le second envoi renvoie le virement n° 1', () => {
  const { verdict: v } = jouer('double-envoi', 'livre');
  assert.equal(v.virementsEnregistres, 1);
  assert.equal(v.debitCompte1, 30);
  assert.match(v.resultats[1].resultat, /n° 1 renvoyé/);
});

test('rejeu concurrent, clé vérifiée avant le verrou et sans UNIQUE : double débit', () => {
  const { verdict: v } = jouer('rejeu-concurrent', 'avant-sans-unique');
  assert.equal(v.virementsEnregistres, 2);
  assert.equal(v.debitCompte1, 60);
});

test('rejeu concurrent, clé vérifiée avant le verrou avec UNIQUE : erreur pour le second envoi', () => {
  const { verdict: v } = jouer('rejeu-concurrent', 'avant-unique');
  assert.equal(v.virementsEnregistres, 1);
  assert.equal(v.debitCompte1, 30);
  assert.match(v.resultats[1].resultat, /duplicate key/);
});

test('rejeu concurrent, fonction du livre : le second envoi attend puis renvoie le même virement', () => {
  const { fin, verdict: v } = jouer('rejeu-concurrent', 'livre');
  assert.equal(v.virementsEnregistres, 1);
  assert.equal(v.debitCompte1, 30);
  assert.match(v.resultats[1].resultat, /n° 1 renvoyé/);
  assert.ok(fin.journal.some((l) => l.startsWith('Envoi 2 attend Envoi 1')));
});

test('panne au milieu sans transaction : 30 € disparaissent, puis le renvoi débite encore', () => {
  const { verdict: v } = jouer('panne', 'sans-transaction');
  assert.equal(v.sommeAvant, 150);
  assert.equal(v.sommeApres, 120);
  assert.equal(v.debitCompte1, 60);
});

test('panne au milieu avec la fonction du livre : annulation, puis un seul virement au renvoi', () => {
  const { fin, verdict: v } = jouer('panne', 'livre');
  assert.equal(v.sommeApres, v.sommeAvant);
  assert.equal(v.debitCompte1, 30);
  assert.equal(v.virementsEnregistres, 1);
  assert.equal(fin.virements[0].id, 2); // l'identifiant 1 a été consommé par la transaction annulée
  assert.equal(v.lignesAudit, 1);
});

test('virements croisés naïfs : interblocage, la première session en attente est annulée', () => {
  const { verdict: v } = jouer('croises', 'naif');
  assert.match(v.resultats[0].resultat, /deadlock/);
  assert.equal(v.resultats[1].resultat, 'terminée');
  assert.equal(v.sommeApres, v.sommeAvant);
});

test('virements croisés ordonnés : pas d’interblocage, les deux passent', () => {
  const { fin, verdict: v } = jouer('croises', 'livre');
  assert.deepEqual(
    v.resultats.map((r) => r.resultat),
    ['virement n° 1', 'virement n° 2'],
  );
  assert.equal(fin.soldes[1], 90);
  assert.equal(fin.soldes[2], 60);
  assert.equal(v.virementsEnregistres, 2);
});

test('le moteur avance pas à pas sans modifier l’état précédent', () => {
  const s0 = trouverScenario('croises').versions[0].creer();
  const s1 = etape(s0);
  assert.equal(s0.journal.length, 0);
  assert.equal(s1.journal.length, 1);
  assert.equal(sommeSoldes(s1), 150);
});

test('tous les scénarios se terminent et conservent la somme quand une transaction est utilisée', () => {
  for (const s of SCENARIOS) {
    for (const v of s.versions) {
      const { fin, verdict: r } = jouer(s.id, v.id);
      assert.ok(fin.sessions.every((x) => x.etat === 'terminee' || x.etat === 'erreur'), `${s.id}/${v.id}`);
      if (v.id === 'livre') assert.equal(r.sommeApres, r.sommeAvant);
    }
  }
});

// ---------------------------------------------------------------------------
// Page 5 : DORA
// ---------------------------------------------------------------------------

test('incident carte : majeur (service critique + clients + réputation)', () => {
  const c = classerIncident(INCIDENT_CARTE.donnees);
  assert.equal(c.majeur, true);
  assert.deepEqual(
    c.seuils.filter((s) => s.atteint).map((s) => s.critere),
    ['Clients, contreparties et transactions', 'Atteinte à la réputation'],
  );
});

test('sans atteinte à la réputation, « tous les clients + service critique » ne suffit pas', () => {
  const c = classerIncident({ ...INCIDENT_CARTE.donnees, atteinteReputation: false });
  assert.equal(c.majeur, false);
});

test('47 minutes ne franchissent pas le seuil de durée (2 h d’interruption)', () => {
  const s = seuilsAtteints(INCIDENT_CARTE.donnees).find((x) => x.critere.startsWith('Durée'))!;
  assert.equal(s.atteint, false);
});

test('accès malveillant réussi sur un service critique : majeur à lui seul', () => {
  const c = classerIncident({ ...INCIDENT_CARTE.donnees, atteinteReputation: false, clientsTouches: 10, accesMalveillant: true });
  assert.equal(c.majeur, true);
});

test('pas de service critique touché : jamais majeur', () => {
  assert.equal(classerIncident({ ...INCIDENT_CARTE.donnees, serviceCritique: false }).majeur, false);
});

test('Pâques 2026 tombe le 5 avril ; le 14 juillet est férié ; jours ouvrables', () => {
  assert.equal(paques(2026), Date.UTC(2026, 3, 5));
  assert.equal(paques(2025), Date.UTC(2025, 3, 20));
  assert.ok(joursFeries(2026).includes(Date.UTC(2026, 6, 14)));
  assert.equal(estJourOuvrable(d(14, 7, 10, 0)), false);
  assert.equal(estJourOuvrable(d(15, 7, 10, 0)), true);
  assert.equal(estJourOuvrable(d(25, 5, 10, 0)), false); // lundi de Pentecôte 2026
  assert.equal(midiJourOuvrableSuivant(d(21, 6, 22, 40)), d(22, 6, 12, 0));
});

test('dates du cas : jours de la semaine', () => {
  assert.equal(jourSemaine(d(17, 1, 0, 0, 2025)), 5); // vendredi 17 janvier 2025
  assert.equal(jourSemaine(INCIDENT_CARTE.debut), 4); // jeudi 18 juin 2026
  assert.equal(jourSemaine(INCIDENT_CARTE.rapportIntermediaire), 6); // samedi 20 juin
  assert.equal(jourSemaine(INCIDENT_CARTE.rapportFinal), 3); // mercredi 15 juillet
  assert.equal(jourSemaine(d(11, 10, 6, 0)), 0); // dimanche 11 octobre 2026 (exercice régional)
  assert.equal(jourSemaine(INCIDENT_SAMEDI.connaissance), 6); // samedi 12 septembre 2026
});

test('incident carte : chronologie (47 min, 1 h 13, 1 h 45, 2 h 58, 42 h 20, 24 j 17 h)', () => {
  const I = INCIDENT_CARTE;
  assert.equal((I.retablissement - I.debut) / 60_000, 47);
  assert.equal((I.classification - I.debut) / 60_000, 73);
  assert.equal((I.notificationInitiale - I.classification) / 60_000, 105);
  assert.equal((I.notificationInitiale - I.debut) / 60_000, 178);
  assert.equal((I.rapportIntermediaire - I.notificationInitiale) / 60_000, 42 * 60 + 20);
  assert.equal((I.rapportFinal - I.rapportIntermediaire) / H, 24 * 24 + 17);
});

test('incident carte : échéances DORA d’un établissement de crédit, toutes tenues', () => {
  const I = INCIDENT_CARTE;
  const e = echeancesDora({
    connaissance: I.debut,
    classification: I.classification,
    entite: 'etablissement-credit',
    envoiInitiale: I.notificationInitiale,
    envoiIntermediaire: I.rapportIntermediaire,
  });
  assert.equal(e[0].limite, d(19, 6, 0, 55)); // 4 h après 20:55
  assert.equal(e[1].limite, d(21, 6, 22, 40)); // dimanche : pas de report pour une banque
  assert.equal(e[1].limiteReportee, null);
  assert.equal(e[2].limite, d(20, 7, 17, 0)); // lundi 20 juillet
  assert.ok(I.notificationInitiale <= e[0].limite);
  assert.ok(I.rapportIntermediaire <= e[1].limite);
  assert.ok(I.rapportFinal <= e[2].limite);
});

test('question 4 : samedi 23 h, classé dimanche 9 h → notification initiale dimanche 13 h, sans report', () => {
  const e = echeancesDora({ ...INCIDENT_SAMEDI, entite: 'etablissement-credit' });
  assert.equal(e[0].limite, d(13, 9, 13, 0));
  assert.equal(e[0].limiteReportee, null);
  assert.equal(e[1].limite, d(16, 9, 13, 0)); // mercredi
  assert.equal(e[2].limite, d(16, 10, 13, 0)); // vendredi
  // Une entité qui n'est pas exclue du § 4 aurait pu attendre lundi midi
  const autre = echeancesDora({ ...INCIDENT_SAMEDI, entite: 'autre' });
  assert.equal(autre[0].limiteReportee, d(14, 9, 12, 0));
});

test('classification tardive (plus de 24 h) : 4 h après la classification (art. 5, § 2)', () => {
  const e = echeancesDora({ connaissance: d(1, 6, 8, 0), classification: d(2, 6, 14, 0), entite: 'etablissement-credit' });
  assert.equal(e[0].limite, d(2, 6, 18, 0));
  // Classification à 22 h : la borne des 24 h l'emporte
  const f = echeancesDora({ connaissance: d(1, 6, 8, 0), classification: d(2, 6, 6, 0), entite: 'etablissement-credit' });
  assert.equal(f[0].limite, d(2, 6, 8, 0));
});

test('rapport final un jour férié : report à midi le jour ouvrable suivant, même pour une banque', () => {
  // Rapport intermédiaire envoyé le dimanche 14 juin 2026 à 9 h : limite du rapport final le mardi 14 juillet (férié)
  const e = echeancesDora({
    connaissance: d(10, 6, 9, 0),
    classification: d(10, 6, 10, 0),
    entite: 'etablissement-credit',
    envoiInitiale: d(10, 6, 12, 0),
    envoiIntermediaire: d(14, 6, 9, 0),
  });
  assert.equal(e[2].limite, d(14, 7, 9, 0));
  assert.equal(e[2].limiteReportee, d(15, 7, 12, 0));
});

// ---------------------------------------------------------------------------
// Page 6 : les résultats
// ---------------------------------------------------------------------------

test('incident carte : 47 min = 233 % du budget de 28 jours, 89 % d’une année à 99,99 %', () => {
  proche(partDuBudgetPct(47, 0.9995, 28), 233.13, 0.01);
  proche(partDuBudgetPct(47, 0.9999, 365), 89.42, 0.01);
});

test('le budget redevient positif quand l’incident sort de la fenêtre : 18 juin + 28 jours = 16 juillet', () => {
  assert.equal(INCIDENT_CARTE.debut + 28 * 24 * H, d(16, 7, 19, 42));
});

test('objectifs tenus : bascule de site 41 s < 2 min ; régionale 52 min < 1 h ; retard 3,4 s < 10 s ; restauration 5 h 40 < 24 h', () => {
  assert.ok(41 < 120);
  assert.ok(52 < 60);
  assert.ok(3.4 < 10 && 3.4 < 5);
  assert.ok(5 * 60 + 40 < 24 * 60);
});

test('pgbench : 171 échecs sur 800 = 21,4 % ; trois essais entre 18,5 % et 21,4 %', () => {
  proche((171 / 800) * 100, 21.375);
  proche((148 / 800) * 100, 18.5);
  proche((156 / 800) * 100, 19.5);
  assert.equal(629 + 171, 800);
  assert.equal(800 * 2, 1600); // une exécution du scénario = deux virements
});
