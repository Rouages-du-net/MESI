// Vérifie les calculs et les règles du chapitre 19, et chaque valeur chiffrée citée dans ses pages.
// Lancer : node --test tests/communication.test.ts (Node ≥ 22.18 exécute le TypeScript sans compilation).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CADENCES,
  COMPOSANTS,
  FIL_ROUGE,
  HISTORIQUE,
  MANUELLE_FIL_ROUGE,
  ajouterJoursOuvres,
  bilanPage,
  disponibiliteAffichee,
  etatGeneral,
  formatDureeMin,
  formatHeure,
  genererMessage,
  intervalles,
  jourSemaine,
  lireEnvois,
  lireHeure,
  nombreDefauts,
  pageAffichee,
  planifierMessages,
  relire,
  scenarioFilRouge,
  typeProbable,
  verifierEnvois,
  type ChampsMessage,
  MODELE_DEBUT,
  MODELE_MAJ,
  MODELE_FIN,
  COMPTE_RENDU,
  MAUVAIS,
  CORRIGE,
  PIEGE,
} from '../src/lib/communication.ts';

const proche = (reel: number, attendu: number, tolerance = 1e-9) =>
  assert.ok(Math.abs(reel - attendu) <= tolerance, `${reel} ≠ ${attendu} (± ${tolerance})`);
const regles = (texte: string, o = {}) => relire(texte, o).map((c) => c.regle).sort();
const defauts = (texte: string, o = {}) => relire(texte, o).filter((c) => c.gravite === 'defaut').map((c) => c.regle).sort();

// --- Heures et durées -----------------------------------------------------------------

test('lecture et écriture des heures', () => {
  assert.equal(lireHeure('10:45'), 645);
  assert.equal(lireHeure('10 h 45'), 645);
  assert.equal(lireHeure('10h45'), 645);
  assert.equal(lireHeure('15 h'), 900);
  assert.ok(Number.isNaN(lireHeure('bientôt')));
  assert.ok(Number.isNaN(lireHeure('25:00')));
  assert.equal(formatHeure(645), '10 h 45');
  assert.equal(formatHeure(900), '15 h');
  assert.equal(formatHeure(1440 + 30), '0 h 30');
  assert.equal(formatDureeMin(75), '1 h 15');
  assert.equal(formatDureeMin(30), '30 min');
});

test('fil rouge : le lundi 16 février 2026 et ses durées', () => {
  assert.equal(jourSemaine('2026-02-16'), 'lundi');
  assert.equal(jourSemaine('2026-02-20'), 'vendredi');
  assert.equal(FIL_ROUGE.retablissement - FIL_ROUGE.debutImpact, 75); // 1 h 15
  assert.equal(FIL_ROUGE.envois[0].heure - FIL_ROUGE.declaration, 5); // premier message 5 min après la déclaration
  assert.equal(FIL_ROUGE.envois[0].heure - FIL_ROUGE.debutImpact, 15); // et 15 min après le début de l'impact
  // La mémoire s'est remplie de 8 h 40 à 10 h 30 : 1 h 50, « un peu moins de deux heures »
  assert.equal(lireHeure('10:30') - lireHeure('08:40'), 110);
});

// --- Cadence -------------------------------------------------------------------------

test('tableau des cadences', () => {
  assert.equal(CADENCES.P1.premierMin, 15);
  assert.equal(CADENCES.P1.intervalleMin, 30);
  assert.equal(CADENCES.P2.premierMin, 30);
  assert.equal(CADENCES.P2.intervalleMin, 60);
  assert.equal(CADENCES.P3.intervalleMin, null);
  assert.equal(CADENCES.P1.rapportJoursOuvres, 5);
});

test('calendrier du fil rouge : 10 h 45, 11 h 15, fin à 11 h 45', () => {
  const plan = planifierMessages({ priorite: 'P1', declaration: FIL_ROUGE.declaration, premierEnvoi: 645, retablissement: 705 });
  assert.deepEqual(
    plan.map((e) => [e.type, formatHeure(e.heure), e.prochain === null ? null : formatHeure(e.prochain)]),
    [
      ['premier', '10 h 45', '11 h 15'],
      ['mise-a-jour', '11 h 15', '11 h 45'],
      ['fin', '11 h 45', null],
    ],
  );
  // Sans heure d'envoi : la limite, 10 h 55
  const auPlusTard = planifierMessages({ priorite: 'P1', declaration: 640, retablissement: 705 });
  assert.deepEqual(auPlusTard.map((e) => formatHeure(e.heure)), ['10 h 55', '11 h 25', '11 h 45']);
  // Un envoi saisi après la limite est ramené à la limite
  assert.equal(planifierMessages({ priorite: 'P1', declaration: 640, premierEnvoi: 700, retablissement: 705 })[0].heure, 655);
  // P2 déclaré à 10 h 40, rétabli à 13 h : 11 h 10, 12 h 10, fin 13 h
  assert.deepEqual(
    planifierMessages({ priorite: 'P2', declaration: 640, retablissement: 780 }).map((e) => formatHeure(e.heure)),
    ['11 h 10', '12 h 10', '13 h'],
  );
  assert.deepEqual(planifierMessages({ priorite: 'P3', declaration: 640, retablissement: 705 }), []);
});

test('phase longue annoncée : restauration de 12 h 00 à 16 h 30', () => {
  // P1 déclaré à 9 h 50, premier message 10 h, points toutes les 30 min, puis toutes les 90 min dès 12 h
  const plan = planifierMessages({
    priorite: 'P1',
    declaration: 590,
    premierEnvoi: 600,
    retablissement: 990,
    phaseLongue: { debut: 720, intervalle: 90 },
  });
  assert.deepEqual(plan.map((e) => formatHeure(e.heure)), ['10 h', '10 h 30', '11 h', '11 h 30', '12 h', '13 h 30', '15 h', '16 h 30']);
  assert.equal(plan.length, 8);
  // Sans phase longue : 14 messages (13 points de 10 h à 16 h, puis la fin à 16 h 30)
  assert.equal(planifierMessages({ priorite: 'P1', declaration: 590, premierEnvoi: 600, retablissement: 990 }).length, 14);
});

test('rapport écrit P1 : 5 jours ouvrés après le lundi 16 février, le lundi 23', () => {
  assert.equal(ajouterJoursOuvres('2026-02-16', 5), '2026-02-23');
  assert.equal(jourSemaine('2026-02-23'), 'lundi');
  assert.equal(ajouterJoursOuvres('2026-02-20', 1), '2026-02-23'); // vendredi + 1 jour ouvré
});

test('vérification des envois : le fil rouge est conforme', () => {
  const v = verifierEnvois('P1', FIL_ROUGE.declaration, FIL_ROUGE.envois);
  assert.ok(v.every((x) => x.problemes.length === 0));
});

test('vérification des envois : retards, silence, intervalle non expliqué', () => {
  const v = verifierEnvois('P1', 640, [
    { heure: 665, prochain: 695 }, // 25 min après la déclaration
    { heure: 703, prochain: 763 }, // 8 min de retard, prochain point dans 1 h
    { heure: 763, prochain: null }, // pas de prochain point
    { heure: 800, prochain: null, fin: true },
  ]);
  assert.equal(v[0].problemes.length, 1);
  assert.match(v[0].problemes[0], /25 min après la déclaration/);
  assert.equal(v[1].problemes.length, 2);
  assert.match(v[1].problemes[0], /8 min après l'heure annoncée \(11 h 35\)/);
  assert.match(v[1].problemes[1], /1 h plus tard/);
  assert.match(v[2].problemes[0], /Aucune heure de prochain point/);
  assert.equal(v[3].problemes.length, 0);
  // L'espacement expliqué est accepté
  const w = verifierEnvois('P1', 640, [{ heure: 650, prochain: 900, espacementExplique: true }]);
  assert.equal(w[0].problemes.length, 0);
});

// --- Relecture ------------------------------------------------------------------------

test('type de message deviné', () => {
  assert.equal(typeProbable(MODELE_DEBUT), 'debut');
  assert.equal(typeProbable(MODELE_MAJ), 'mise-a-jour');
  assert.equal(typeProbable(MODELE_FIN), 'fin');
  assert.equal(typeProbable(COMPTE_RENDU), 'compte-rendu');
  assert.equal(typeProbable(MAUVAIS), 'debut');
});

test('les modèles du chapitre passent la relecture sans constat', () => {
  for (const m of [MODELE_DEBUT, MODELE_MAJ, MODELE_FIN, COMPTE_RENDU, CORRIGE]) {
    assert.deepEqual(relire(m), [], m.split('\n')[0]);
  }
});

test('le message de l’exercice : six défauts, deux conseils', () => {
  const c = relire(MAUVAIS);
  assert.deepEqual(defauts(MAUVAIS), ['delai-promis', 'familier', 'jargon', 'objet', 'prochain-point', 'reproche'].sort());
  assert.equal(nombreDefauts(c), 6);
  assert.deepEqual(
    c.filter((x) => x.gravite === 'conseil').map((x) => x.regle).sort(),
    ['contournement', 'heure-debut'],
  );
  const jargon = c.find((x) => x.regle === 'jargon')!;
  assert.equal(jargon.extrait, 'cluster · Kubernetes · down');
  const familier = c.find((x) => x.regle === 'familier')!;
  assert.equal(familier.extrait, 'souci · appli · ingés · sont dessus · ça · Désolé · !!');
  assert.equal(c.find((x) => x.regle === 'delai-promis')!.extrait, "devrait être réglé · d'ici 30 min");
});

test('ce qu’on ne dit pas (tableau de la section 19.4)', () => {
  assert.deepEqual(regles('Le portail rencontre quelques lenteurs. Prochain point à 11 h 15.', { type: 'mise-a-jour' }), ['minimisation']);
  assert.deepEqual(regles("C'est sûrement une attaque. Prochain point à 11 h 15.", { type: 'mise-a-jour' }), ['speculation']);
  assert.deepEqual(regles('Ce sera réglé dans 20 minutes.', { type: 'mise-a-jour' }), ['delai-promis', 'prochain-point']);
  assert.deepEqual(regles("C'est la faute de notre hébergeur. Prochain point à 11 h 15.", { type: 'mise-a-jour' }), ['reproche']);
  assert.deepEqual(regles("Aucune donnée n'a été compromise. Prochain point à 11 h 15.", { type: 'mise-a-jour' }), ['donnees']);
  // Les formulations recommandées ne déclenchent rien
  assert.deepEqual(regles('Un de nos fournisseurs est concerné, nous travaillons avec lui. Prochain point à 11 h 15.', { type: 'mise-a-jour' }), []);
  assert.deepEqual(
    regles("Une opération est en cours, qui devrait permettre le rétablissement ; nous vous confirmerons le résultat. Prochaine mise à jour à 11 h 45.", { type: 'mise-a-jour' }),
    [],
  );
});

test('fuseau horaire : signalé seulement pour un public réparti sur plusieurs fuseaux', () => {
  assert.ok(!regles(MODELE_DEBUT).includes('fuseau'));
  assert.ok(regles(MODELE_DEBUT, { plusieursFuseaux: true }).includes('fuseau'));
  const avec = MODELE_DEBUT.replace('11 h 15 au plus tard', '11 h 15 (heure de Paris, UTC+1) au plus tard');
  assert.deepEqual(relire(avec, { plusieursFuseaux: true }), []);
});

test('excuses répétées et mots entiers', () => {
  assert.ok(regles('Objet : [RÉTABLI] Portail client\n\nDésolés. Nous vous prions de nous excuser.').includes('excuses'));
  // « production » ne contient pas le jargon « prod », « download » ne contient pas « down »
  assert.ok(!regles('Objet : [RÉTABLI] Portail client\n\nLa production et le download vont bien.').includes('jargon'));
});

// --- Générateur -------------------------------------------------------------------------

const CHAMPS: ChampsMessage = {
  type: 'debut',
  service: 'le portail client',
  etat: 'inaccessible',
  detail: 'les pages affichent une erreur 502',
  debut: '10:30',
  perimetre: 'tous les utilisateurs sont concernés',
  cause: 'inconnue',
  contournement: 'les commandes urgentes peuvent être passées par téléphone au 01 00 00 00 00 (numéro fictif)',
  heure: '11:15',
  signature: 'Le support TechCorp',
};

test('générateur : le premier message du fil rouge', () => {
  const m = genererMessage(CHAMPS);
  assert.equal(m.objet, '[INCIDENT EN COURS] Portail client inaccessible');
  assert.match(m.texte, /Le portail client est inaccessible depuis 10 h 30 : les pages affichent une erreur 502\. Tous les utilisateurs sont concernés\./);
  assert.match(m.texte, /Prochaine information : 11 h 15 au plus tard\./);
  assert.deepEqual(m.constats, []);
});

test('générateur : défauts signalés', () => {
  const sansPoint = genererMessage({ ...CHAMPS, heure: '' });
  assert.deepEqual(sansPoint.constats.map((c) => c.regle), ['prochain-point']);
  const flou = genererMessage({ ...CHAMPS, heure: 'dans la matinée' });
  assert.deepEqual(flou.constats.map((c) => c.regle), ['prochain-point', 'heure-illisible']);
  const sansContournement = genererMessage({ ...CHAMPS, contournement: '' });
  assert.deepEqual(sansContournement.constats.map((c) => [c.regle, c.gravite]), [['contournement', 'conseil']]);
  const cause = genererMessage({ ...CHAMPS, cause: 'identifiee', causeTexte: 'le pool JDBC est saturé' });
  assert.deepEqual(cause.constats.map((c) => c.regle).sort(), ['cause-precoce', 'jargon']);
  const fuseau = genererMessage(CHAMPS, { plusieursFuseaux: true });
  assert.deepEqual(fuseau.constats.map((c) => c.regle), ['fuseau']);
  assert.deepEqual(genererMessage({ ...CHAMPS, fuseau: 'heure de Paris' }, { plusieursFuseaux: true }).constats, []);
});

test('générateur : mise à jour et fin', () => {
  const maj = genererMessage({
    ...CHAMPS,
    type: 'mise-a-jour',
    envoi: '11:15',
    precedent: '10:45',
    changement: 'un redémarrage a rétabli le service quelques minutes, sans succès durable.',
    cause: 'piste',
    causeTexte: 'elle concerne la mise à jour du portail installée ce matin',
    heure: '11:45',
  });
  assert.equal(maj.objet, '[MISE À JOUR 11 h 15] Portail client inaccessible');
  assert.match(maj.texte, /Le portail client reste inaccessible/);
  assert.deepEqual(maj.constats, []);
  const fin = genererMessage({ ...CHAMPS, type: 'fin', heure: '11:45', cause: 'identifiee', causeTexte: 'un défaut de la mise à jour du matin' });
  assert.equal(fin.objet, '[RÉTABLI] Portail client');
  assert.match(fin.texte, /fonctionne normalement depuis 11 h 45/);
  assert.deepEqual(fin.constats, []);
  // Article élidé
  assert.equal(genererMessage({ ...CHAMPS, service: "l'application de réservation", etat: 'indisponible' }).objet, '[INCIDENT EN COURS] Application de réservation indisponible');
});

// --- Page de statut ----------------------------------------------------------------------

test('état général : le composant le plus touché', () => {
  assert.equal(etatGeneral(['operationnel', 'operationnel']), 'Tous les services sont opérationnels');
  assert.equal(etatGeneral(['operationnel', 'maintenance']), 'Maintenance en cours');
  assert.equal(etatGeneral(['degrade', 'maintenance']), 'Perturbation partielle');
  assert.equal(etatGeneral(['indisponible', 'operationnel', 'operationnel', 'operationnel']), 'Perturbation majeure');
});

test('disponibilité affichée sur 90 jours selon les règles', () => {
  const strict = { degradeCompte: true, maintenanceComptee: true };
  const souple = { degradeCompte: false, maintenanceComptee: false };
  assert.equal(COMPOSANTS.length, 4);
  // Portail : 70 min sur 129 600 → 99,946 %
  proche(disponibiliteAffichee(HISTORIQUE, 'Portail client', 90, souple), 1 - 70 / 129600);
  proche(disponibiliteAffichee(HISTORIQUE, 'Portail client', 90, souple) * 100, 99.946, 0.001);
  // API : lenteurs 35 min, 100 % ou 99,973 %
  assert.equal(disponibiliteAffichee(HISTORIQUE, 'API partenaires', 90, souple), 1);
  proche(disponibiliteAffichee(HISTORIQUE, 'API partenaires', 90, strict) * 100, 99.973, 0.001);
  // Paiement : maintenance 1 h, 100 % ou 99,954 %
  assert.equal(disponibiliteAffichee(HISTORIQUE, 'Paiement', 90, souple), 1);
  proche(disponibiliteAffichee(HISTORIQUE, 'Paiement', 90, strict) * 100, 99.954, 0.001);
  // Les 90 jours précédant le 16 février 2026 remontent au 18 novembre 2025 : les trois épisodes y sont
  const d = new Date('2026-02-16T12:00:00Z');
  d.setUTCDate(d.getUTCDate() - 90);
  assert.equal(d.toISOString().slice(0, 10), '2025-11-18');
});

test('scénario minute par minute : sonde en alerte à 10 h 36', () => {
  const s = scenarioFilRouge();
  assert.equal(s.reel.filter(Boolean).length, 70); // 75 min moins les 5 min de rétablissement
  assert.deepEqual(intervalles(s.reel, s.origine).map(([a, b]) => [formatHeure(a), formatHeure(b)]), [
    ['10 h 30', '10 h 50'],
    ['10 h 55', '11 h 45'],
  ]);
  assert.deepEqual(intervalles(s.sonde, s.origine).map(([a, b]) => [formatHeure(a), formatHeure(b)]), [
    ['10 h 10', '10 h 14'],
    ['10 h 36', '10 h 50'],
    ['11 h 01', '11 h 45'],
  ]);
});

test('qui met la page à jour : sonde seule ou personne', () => {
  const s = scenarioFilRouge();
  const auto = bilanPage(s, pageAffichee(s, 'sonde'), false);
  assert.deepEqual(auto, { optimiste: 12, pessimiste: 4, changements: 6, inaccessible: 0 });
  const humain = bilanPage(s, pageAffichee(s, 'manuelle'), false);
  assert.deepEqual(humain, { optimiste: 15, pessimiste: 5, changements: 2, inaccessible: 0 });
  // Passer la page en panne dès la déclaration (10 h 40) : 10 minutes optimistes
  assert.equal(bilanPage(s, pageAffichee(s, 'manuelle', [[40, 105]]), false).optimiste, 10);
  // Hébergée avec le portail : inaccessible pendant les 70 minutes de panne
  const commun = bilanPage(s, pageAffichee(s, 'manuelle', MANUELLE_FIL_ROUGE), true);
  assert.deepEqual(commun, { optimiste: 0, pessimiste: 5, changements: 2, inaccessible: 70 });
});

test('lecture des envois saisis ligne par ligne', () => {
  const { envois, illisibles } = lireEnvois('10:45 -> 11:15\n11 h 15 → 13 h expliqué\n\n12h00\n11:45 fin\nplus tard');
  assert.deepEqual(envois, [
    { heure: 645, prochain: 675, fin: undefined, espacementExplique: undefined },
    { heure: 675, prochain: 780, fin: undefined, espacementExplique: true },
    { heure: 720, prochain: null, fin: undefined, espacementExplique: undefined },
    { heure: 705, prochain: null, fin: true, espacementExplique: undefined },
  ]);
  assert.deepEqual(illisibles, [6]);
});

test('la mise à jour piégée du relecteur : six défauts, deux conseils', () => {
  assert.equal(typeProbable(PIEGE), 'mise-a-jour');
  const c = relire(PIEGE);
  assert.deepEqual(defauts(PIEGE), ['delai-promis', 'familier', 'minimisation', 'prochain-point', 'reproche', 'speculation'].sort());
  assert.deepEqual(c.filter((x) => x.gravite === 'conseil').map((x) => x.regle).sort(), ['donnees', 'excuses']);
});

test('contrôle « une autre équipe, le même jour » (planificateur)', () => {
  const { envois } = lireEnvois('11:05 -> 11:30\n11:42 -> 12:42\n12:42\n13:10 fin');
  const v = verifierEnvois('P1', 640, envois);
  assert.deepEqual(v.map((x) => x.problemes.length), [1, 2, 1, 0]);
  assert.match(v[0].problemes[0], /25 min après la déclaration/);
  assert.match(v[1].problemes[0], /12 min après l'heure annoncée \(11 h 30\)/);
  assert.match(v[2].problemes[0], /Aucune heure de prochain point/);
});

test('limites du relecteur (page d’exercice)', () => {
  const vague = "L'application est indisponible depuis 14 h 10 à cause d'un problème. Prochaine information à 14 h 45.";
  assert.equal(nombreDefauts(relire(vague)), 0);
  assert.ok(defauts("C'est la faute de notre hébergeur.").includes('reproche'));
  assert.ok(defauts("Ce sera réglé d'ici 30 min.").includes('delai-promis'));
  assert.deepEqual(regles(CORRIGE, { plusieursFuseaux: true }), ['fuseau']);
});
