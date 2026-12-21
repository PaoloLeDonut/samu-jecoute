// Fenêtre 1 : prise d'appel (dialogue, dossier, interrogatoire, moyens).
/* global GEOLOC_RECUE, Audio, ouvrirFichePatient, libelleStatutVehicule, window, document, abonner, echapper, majHTML, formatHeure, formatDuree,
   htmlDialogue, creerFormulaire, creerQuestions, syntheseDossier, creerCarte, REF,
   distanceKm, positionVehicule, delaiArriveeMs, familleMoyen, STATUTS_ENGAGEABLES,
   LIBELLES_STATUT_VEHICULE, LIBELLES_STATUT_DOSSIER, estMR, htmlPartenaires, gererClicPartenaires, htmlDecisions,
   POSTE, apresRendu, htmlBilans, majHTMLOrientation, gererClicBilan, basculerFicheEtablissement, ouvrirImpression */
/* exported dossierEcran */

const api = window.samu;
const $ = (id) => document.getElementById(id);

const ui = {
  suivant: $('btn-suivant'),
  attente: $('btn-attente'),
  rm: $('btn-rm'),
  raccrocher: $('btn-raccrocher'),
  fermer: $('btn-fermer'),
  compteur: $('compteur'),
  infoAppel: $('info-appel'),
  dialogue: $('dialogue'),
  numDossier: $('num-dossier'),
  moyens: $('moyens'),
  infoLieu: $('info-lieu'),
  etatMessage: $('etat-message'),
};

let etat = null;
let formulaire = null;
let questions = null;
let ongletPatient = null;
let appelVuMR = null; // dernier appel pris par le MR (ouverture automatique du bilan)
let dossierAffiche = null; // id du dossier affiché dans le formulaire
let nbLignesDialogue = -1;
let dernierAppelEntrant = 0;
let carte = null;
let lieuCentre = null; // dernier lieu sur lequel la carte a été centrée
let filtreFamille = '';
let dernierMessage = 0;

const envoyer = (action) => api.dispatch(action);

// ---- Barre d'outils ----------------------------------------------------

ui.suivant.addEventListener('click', () => envoyer({ type: 'APPEL_SUIVANT' }));
ui.attente.addEventListener('click', () => envoyer({ type: 'METTRE_EN_ATTENTE' }));
// Transfert au médecin régulateur : l'ARM rédige d'abord sa transmission (poste.js).
ui.rm.addEventListener('click', () => (typeof POSTE !== 'undefined' ? POSTE.ouvrirTransmission() : envoyer({ type: 'TRANSFERER_RM' })));
ui.raccrocher.addEventListener('click', () => envoyer({ type: 'RACCROCHER' }));
ui.fermer.addEventListener('click', () => {
  const d = dossierEcran();
  if (!d) return;
  // Appel grave sans aucun moyen engagé : on demande confirmation.
  const p = d.regulation && d.regulation.priorite;
  if (['P0', 'P1'].includes(p) && !d.moyens.length && d.statut !== 'termine') confirmerFermeture(p);
  else envoyer({ type: 'FERMER_DOSSIER' });
});

// Confirmation de fermeture (P0/P1 sans moyen engagé).
const modaleFermer = document.createElement('div');
modaleFermer.className = 'modale-fond';
modaleFermer.hidden = true;
modaleFermer.innerHTML = `<div class="modale fenetre-xp modale-confirmation">
  <div class="titre-modale">PARS 15</div>
  <div class="corps-modale"><span class="icone-avertissement">⚠</span><p></p></div>
  <div class="boutons-modale">
    <button type="button" class="btn" data-fermer-dossier="oui">Oui</button>
    <button type="button" class="btn" data-fermer-dossier="non">Non</button>
  </div>
</div>`;
document.body.appendChild(modaleFermer);
function confirmerFermeture(priorite) {
  modaleFermer.querySelector('p').textContent = `Appel classé ${priorite}. Aucun moyen engagé. Souhaitez-vous vraiment fermer le dossier ?`;
  modaleFermer.hidden = false;
  setTimeout(() => modaleFermer.querySelector('[data-fermer-dossier="non"]').focus(), 0);
}
modaleFermer.addEventListener('click', (e) => {
  const b = e.target.closest('[data-fermer-dossier]');
  if (!b) return;
  modaleFermer.hidden = true;
  if (b.dataset.fermerDossier === 'oui') envoyer({ type: 'FERMER_DOSSIER' });
});
modaleFermer.addEventListener('keydown', (e) => { if (e.key === 'Escape') modaleFermer.hidden = true; });
$('partenaires').addEventListener('pointerdown', (e) => {
  const b = e.target.closest('button:not(:disabled)');
  if (b) gererClicPartenaires(b);
});
$('decisions').addEventListener('pointerdown', (e) => {
  const b = e.target.closest('button:not(:disabled)');
  if (b) gererClicPartenaires(b);
});
// Bilan reçu pendant l'appel (VSAV du CODIS, SMUR…) : orientation sans quitter l'appel.
$('bilans-appel').addEventListener('pointerdown', (e) => {
  const b = e.target.closest('button:not(:disabled)');
  if (b && b.dataset.ficheDossier) { ouvrirFichePatient(b.dataset.ficheDossier, b.dataset.fichePatient, b.dataset.vueFiche); return; }
  if (b) gererClicBilan(b);
});

// F8 : simule un appel entrant immédiatement (pratique pour tester).
document.addEventListener('keydown', (e) => {
  if (e.key === 'F8') envoyer({ type: 'SIMULER_APPEL' });
});

ui.infoLieu.addEventListener('pointerdown', (e) => {
  const b = e.target.closest('[data-geoloc]');
  if (b) envoyer({ type: 'LOCALISER_GEOLOC', dossierId: b.dataset.geoloc });
  const a = e.target.closest('[data-abonne]');
  if (a) envoyer({ type: 'LOCALISER_ABONNE', dossierId: a.dataset.abonne });
  const f = e.target.closest('[data-fiche-etab]');
  if (f) basculerFicheEtablissement(f.dataset.ficheEtab);
});

ui.moyens.addEventListener('pointerdown', (e) => {
  const engager = e.target.closest('[data-engager]');
  const liberer = e.target.closest('[data-liberer]');
  const file = e.target.closest('[data-mettre-en-file]');
  const retirer = e.target.closest('[data-retirer-file]');
  const ligne = e.target.closest('[data-vehicule]');
  if (file && !file.disabled) envoyer({ type: 'METTRE_EN_FILE', vehiculeId: file.dataset.mettreEnFile, dossierId: file.dataset.dossier || null });
  else if (retirer) envoyer({ type: 'RETIRER_DE_FILE', vehiculeId: retirer.dataset.retirerFile, dossierId: retirer.dataset.dossier });
  else if (engager) envoyer({ type: 'ENGAGER_MOYEN', vehiculeId: engager.dataset.engager });
  else if (liberer) envoyer({ type: 'LIBERER_MOYEN', vehiculeId: liberer.dataset.liberer });
  else if (ligne && carte) carte.centrerVehicule(ligne.dataset.vehicule, etat);
});

$('filtres-moyens').addEventListener('click', (e) => {
  const b = e.target.closest('[data-famille]');
  if (!b) return;
  filtreFamille = b.dataset.famille;
  document.querySelectorAll('#filtres-moyens [data-famille]').forEach((x) => x.classList.toggle('actif', x === b));
  if (etat) rendu(etat);
});
$('seulement-dispo').addEventListener('change', () => etat && rendu(etat));

// ---- Construction (une fois le catalogue reçu) ---------------------------

function initialiser() {
  const { catalog } = REF;
  // Saisie dans le formulaire → envoi au moteur (avec un léger délai).
  const minuteries = new Map();
  formulaire = creerFormulaire($('formulaire'), catalog, {
    onSaisie(champ, valeur, immediat) {
      if (!dossierAffiche) return;
      const dossierId = dossierAffiche;
      clearTimeout(minuteries.get(champ));
      const maj = () => envoyer({ type: 'MAJ_DOSSIER', dossierId, champ, valeur });
      if (immediat) maj();
      else minuteries.set(champ, setTimeout(maj, 250));
    },
    communes: REF.communes,
    chercherAdresses: api.chercherAdresses,
    onLocaliser(lieu) {
      if (!dossierAffiche) return;
      // La saisie en cours est remplacée par la proposition choisie.
      ['circonstances.adresse', 'circonstances.commune'].forEach((c) => clearTimeout(minuteries.get(c)));
      envoyer({ type: 'LOCALISER', dossierId: dossierAffiche, ...lieu });
    },
  });
  $('formulaire').addEventListener('submit', (e) => e.preventDefault());
  ongletPatient = brancherOngletPatient($('formulaire'), formulaire);

  questions = creerQuestions(
    $('questions'),
    catalog,
    (questionId) => envoyer({ type: 'POSER_QUESTION', questionId }),
    (consigneId) => envoyer({ type: 'DONNER_CONSIGNE', consigneId }),
    { orienterDans: $('orienter'), reflexesDans: $('reflexes') },
  );

  carte = creerCarte($('carte'), { onDossier: (id) => api.ouvrirDossier(id) });
}

// ---- Rendu ---------------------------------------------------------------

function appelEnCours() {
  const op = etat && etat.operateurs[api.operateurId];
  return op ? etat.appels.find((a) => a.id === op.appelActifId) : null;
}

/**
 * Dossier à l'écran : celui de l'appel en cours, sinon celui resté ouvert
 * après le raccroché (jusqu'à « Fermer dossier »).
 */
function dossierEcran() {
  const appel = appelEnCours();
  const op = etat && etat.operateurs[api.operateurId];
  const id = (appel && appel.dossierId) || (op && op.dossierOuvertId);
  return id ? etat.dossiers.find((d) => d.id === id) || null : null;
}

function rendu(nouvelEtat, evenement) {
  etat = nouvelEtat;
  if (!formulaire) initialiser();
  const appel = appelEnCours();
  const dossier = dossierEcran();
  // L'appelant crie une aggravation : alarme.
  if (evenement && evenement.type === 'INTERRUPTION' && appel && evenement.appelId === appel.id) alarme();

  renduBarre(appel, dossier);
  majHTML($('partenaires'), htmlPartenaires(dossier || null, !!dossier, appel || null));
  $('decisions').hidden = !estMR(etat);
  majHTML($('decisions'), htmlDecisions(dossier || null, etat, !!dossier));
  // Bilans en attente sur l'appel en cours, sauf ceux dictés au téléphone :
  // ceux-là se lisent uniquement dans le dialogue (et la fiche BILAN).
  const bilansAppel = dossier && (dossier.bilans.some((b) => !b.traite && !b.masque) || etat.vehicules.some((v) => v.dossierId === dossier.id && v.mission && v.mission.refus))
    ? htmlBilans([dossier], etat, { compact: true }) : '';
  $('bilans-appel').hidden = !bilansAppel;
  majHTMLOrientation($('bilans-appel'), bilansAppel);
  renduDialogue(appel, dossier);
  renduBandeauNumero(appel, dossier);
  renduFormulaire(dossier);
  ongletPatient.maj(dossier || null, etat);
  majFichePatient(etat);
  ouvrirBilanPourMR(appel, dossier);
  renduMoyens(dossier);
  renduCarte(dossier);
  questions.modeMR(estMR(etat));
  questions.maj(appel);
  const op = etat.operateurs[api.operateurId];
  const message = op && op.message && Date.now() - op.message.a < 8000 ? op.message : null;
  ui.etatMessage.classList.toggle('alerte', !!message);
  ui.etatMessage.textContent = message ? message.texte : appel
    ? `Communication en cours — ${appel.telephone} — Dossier ${dossier ? dossier.numero : '?'}`
    : dossier ? `Appel terminé — Dossier ${dossier.numero} ouvert (« Fermer dossier » pour passer à l'appel suivant)`
      : 'Prêt';
  if (message && message.a > dernierMessage) {
    dernierMessage = message.a;
    bipBilan();
  }
  majPredecroche(appel);
  if (typeof apresRendu === 'function') apresRendu(appel, dossier);
}

// ---- Prédécroché : appel sortant qui sonne -----------------------------------

let audioPredecroche = null;
/**
 * Joue en boucle le prédécroché tant que la personne appelée n'a pas
 * décroché : contre-appel, conférence à trois, service hospitalier appelé.
 */
function majPredecroche(appel) {
  const moiId = api.operateurId;
  const sonne = (appel && appel.sonneSortant)
    || etat.dossiers.some((d) => d.avis && d.avis.statut === 'en_cours' && d.avis.etape === 'decroche'
      && (d.avis.operateurId === moiId || (!d.avis.operateurId && moiId === 'local')));
  if (sonne) {
    if (!audioPredecroche) {
      audioPredecroche = new Audio('sons/predecroche.ogg');
      audioPredecroche.loop = true;
      audioPredecroche.volume = 0.6;
    }
    if (audioPredecroche.paused) audioPredecroche.play().catch(() => {});
  } else if (audioPredecroche && !audioPredecroche.paused) {
    audioPredecroche.pause();
    audioPredecroche.currentTime = 0;
  }
}

function renduCarte(dossier) {
  carte.maj(etat, { dossier });
  const loc = dossier && dossier.localisation;
  // Pas encore localisé : on centre sur la géolocalisation de l'appelant.
  const g = dossier && !loc && dossier.geoloc && Number.isFinite(dossier.geoloc.lat) && GEOLOC_RECUE.includes(dossier.geoloc.etat) && dossier.geoloc;
  const cible = loc || g;
  const cle = cible ? `${dossier.id}|${cible.lat}|${cible.lon}` : null;
  if (cle && cle !== lieuCentre) {
    if (loc) carte.centrer(loc, loc.precision === 'adresse' ? 14 : 12);
    else carte.centrer(g, g.etat === 'precise' ? 16 : 14);
    lieuCentre = cle;
  }
}

function renduBarre(appel, dossier) {
  // Le médecin régulateur ne décroche pas les appels entrants : sa file,
  // ce sont les appels transférés en régulation.
  const mr = estMR(etat);
  const entrants = etat.appels.filter((a) => a.statut === (mr ? 'regulation' : 'entrant'));
  const n = entrants.length;
  ui.suivant.hidden = mr;
  ui.rm.hidden = mr;
  // Lignes partenaires (CODIS, police) : signalées à part.
  const lignes = [...new Set(entrants.filter((a) => a.ligne).map((a) => a.ligne))];
  ui.compteur.textContent = (mr
    ? `${n} APPEL${n > 1 ? 'S' : ''} À RÉGULER`
    : `${n} APPEL${n > 1 ? 'S' : ''} EN ATTENTE`) + (lignes.length ? ` — LIGNE ${lignes.join(' + ')}` : '');
  ui.compteur.classList.toggle('sonne', n > 0);
  ui.compteur.classList.toggle('ligne-partenaire', lignes.length > 0);
  // Dossier resté ouvert après le raccroché : il faut le fermer avant de décrocher.
  const bloque = !appel && !!dossier;
  ui.suivant.disabled = n === 0;
  ui.suivant.classList.toggle('bloque', bloque);
  ui.suivant.title = bloque ? 'Fermez le dossier actuel avant de prendre un autre appel.'
    : appel && n ? 'Mettre l\'appel en cours en attente et décrocher le suivant' : '';
  ui.attente.disabled = !appel;
  ui.rm.disabled = !appel;
  ui.raccrocher.disabled = !appel;
  ui.fermer.disabled = !dossier;

  const recent = entrants.reduce((m, a) => ((a.transfereRmA || a.recuA) > ((m && (m.transfereRmA || m.recuA)) || 0) ? a : m), null);
  const plusRecent = recent ? recent.transfereRmA || recent.recuA : 0;
  if (plusRecent > dernierAppelEntrant) {
    sonnerie(!!recent.ligne);
    dernierAppelEntrant = plusRecent;
  }
}

const RANG_PRIORITE = { P0: 0, P1: 1, P2: 2, P3: 3 };

/** File de régulation du médecin : appels transférés, les plus graves d'abord. */
function htmlFileRegulation() {
  const now = Date.now();
  const lignes = etat.appels
    .filter((a) => a.statut === 'regulation')
    .map((a) => ({ a, d: etat.dossiers.find((x) => x.id === a.dossierId) }))
    .filter(({ d }) => d)
    .sort((x, y) => (RANG_PRIORITE[x.d.regulation.priorite] ?? 9) - (RANG_PRIORITE[y.d.regulation.priorite] ?? 9)
      || (x.a.transfereRmA || 0) - (y.a.transfereRmA || 0));
  if (!lignes.length) return '<p class="vide">Aucun appel à réguler.</p>';
  return `<table class="file-regulation">
    <thead><tr><th>Prio.</th><th>Attente</th><th>Motif</th><th>Commune</th><th>Transmission ARM</th><th></th></tr></thead>
    <tbody>${lignes.map(({ a, d }) => `<tr>
      <td><span class="pastille priorite-${echapper(d.regulation.priorite || '')}">${echapper(d.regulation.priorite || '?')}</span></td>
      <td>${formatDuree(now - (a.transfereRmA || a.recuA))}</td>
      <td>${echapper(d.regulation.motif || '—')}</td>
      <td>${echapper(d.circonstances.commune || '—')}</td>
      <td class="resume-arm">${d.transmission ? echapper(d.transmission.texte) : echapper(abregerSiDemande(d.regulation.resume || ''))}</td>
      <td><button type="button" class="btn btn-petit btn-vert" data-prendre="${a.id}">Prendre</button></td>
    </tr>`).join('')}</tbody></table>`;
}

ui.dialogue.addEventListener('pointerdown', (e) => {
  const b = e.target.closest('[data-prendre]');
  if (b) envoyer({ type: 'PRENDRE_REGULATION', appelId: b.dataset.prendre });
});

// ---- Historique du numéro, rattachement à un dossier -------------------------

const chiffres = (t) => String(t || '').replace(/\D/g, '');
let listeRattacherOuverte = false;

/** Appels antérieurs du même numéro (un même numéro = la même personne). */
function historiqueNumero(appel, dossier) {
  const tel = chiffres((appel && appel.telephone) || (dossier && dossier.appelant.telephone));
  if (!tel || tel.length < 8) return { tel: '', passes: [] };
  // Tous les appels de ce numéro (sauf celui en cours), du plus récent au plus ancien.
  const passes = etat.appels
    .filter((a) => chiffres(a.telephone) === tel && (appel ? a.id !== appel.id && a.recuA <= appel.recuA : a.dossierId !== dossier.id))
    .sort((a, b) => b.recuA - a.recuA);
  return { tel: (appel && appel.telephone) || dossier.appelant.telephone, passes };
}

/** Dossiers auxquels rattacher l'appel en cours : les plus proches, puis les plus récents. */
/** Position de géolocalisation déjà reçue (AML ou réseau), sinon null. */
const geolocRecue = (d) => (d.geoloc && Number.isFinite(d.geoloc.lat) && GEOLOC_RECUE.includes(d.geoloc.etat) ? d.geoloc : null);

function candidatsRattachement(dossier) {
  const ref = dossier.localisation || geolocRecue(dossier);
  const now = Date.now();
  return etat.dossiers
    .filter((d) => d.id !== dossier.id && (d.statut !== 'termine' || now - (d.termineA || 0) < 3600e3))
    .map((d) => {
      const lieu = d.localisation || geolocRecue(d);
      return { d, km: ref && lieu ? distanceKm(ref, lieu) : null };
    })
    .sort((x, y) => (x.km ?? 999) - (y.km ?? 999) || (y.d.creeA || 0) - (x.d.creeA || 0))
    .slice(0, 8);
}

function renduBandeauNumero(appel, dossier) {
  const zone = $('bandeau-numero');
  if (!dossier) { zone.hidden = true; majHTML(zone, ''); listeRattacherOuverte = false; return; }
  const { tel, passes } = historiqueNumero(appel, dossier);
  const parDossier = [];
  for (const a of passes) {
    const d = etat.dossiers.find((x) => x.id === a.dossierId);
    if (!parDossier.some((x) => x.a.dossierId && x.a.dossierId === a.dossierId)) parDossier.push({ a, d });
  }
  const historique = !tel ? '' : !parDossier.length
    ? `📇 ${echapper(tel)} : aucun appel antérieur`
    : `📇 ${echapper(tel)} : ${passes.length} appel${passes.length > 1 ? 's' : ''} antérieur${passes.length > 1 ? 's' : ''} — ${parDossier.map(({ a, d }) => (d
      ? `<button type="button" class="btn btn-petit btn-historique" data-ouvrir-dossier="${d.id}" title="${echapper(`${d.regulation.motif || 'Motif non renseigné'} — ${d.fin || d.statut}`)}">${formatHeure(a.recuA)} · ${d.id === dossier.id ? 'ce dossier' : echapper(d.numero)} · ${echapper(String(d.regulation.motif || '—').split(' - ')[0])}${d.statut === 'termine' ? ' · clos' : ''}</button>`
      : `<span class="historique-perdu">${formatHeure(a.recuA)} · appel non décroché</span>`)).join(' ')}`;
  // Rattacher : seulement un dossier « neuf » (cet appel seul, aucun moyen).
  const neuf = dossier.statut !== 'termine' && !dossier.moyens.length
    && etat.appels.filter((a) => a.dossierId === dossier.id).length <= 1;
  const candidats = neuf ? candidatsRattachement(dossier) : [];
  const rattacher = candidats.length ? `<span class="rattacher">
    <button type="button" class="btn btn-petit" data-basculer-rattacher title="Même événement déjà signalé : rattacher cet appel à un dossier existant">🔗 Rattacher à un dossier…</button>
    ${listeRattacherOuverte ? `<div class="liste-rattacher fenetre-xp">${candidats.map(({ d, km }) => `<button type="button" class="ligne-rattacher" data-rattacher="${d.id}">
      <b>${echapper(d.numero)}</b> ${echapper(String(d.regulation.motif || 'Motif non renseigné').split(' - ').slice(-1)[0])}
      <span>${echapper((d.localisation && d.localisation.libelle) || d.circonstances.commune || 'non localisé')}${km !== null ? ` — ${km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`}` : ''} — ouvert à ${formatHeure(d.creeA)}${d.statut === 'termine' ? ' (clos)' : ''}</span>
    </button>`).join('')}</div>` : ''}</span>` : '';
  zone.hidden = !historique && !rattacher;
  majHTML(zone, `<span class="historique-numero">${historique}</span>${rattacher}`);
}

$('bandeau-numero').addEventListener('pointerdown', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.ouvrirDossier) api.ouvrirDossier(b.dataset.ouvrirDossier);
  else if (b.dataset.basculerRattacher !== undefined) { listeRattacherOuverte = !listeRattacherOuverte; rendu(etat); }
  else if (b.dataset.rattacher) { listeRattacherOuverte = false; envoyer({ type: 'RATTACHER_APPEL', dossierId: b.dataset.rattacher }); }
});

function renduDialogue(appel, dossier) {
  // Appel raccroché, dossier encore ouvert : on garde le dialogue sous les yeux.
  const dernier = !appel && dossier && etat.appels.filter((a) => a.dossierId === dossier.id && a.dialogue.length)
    .sort((a, b) => (b.decrocheA || b.recuA || 0) - (a.decrocheA || a.recuA || 0))[0];
  if (dernier) {
    ui.infoAppel.textContent = `— ${dernier.telephone} — appel terminé`;
    if (dernier.dialogue.length === nbLignesDialogue && ui.dialogue.dataset.appel === dernier.id) return;
    ui.dialogue.dataset.appel = dernier.id;
    nbLignesDialogue = dernier.dialogue.length;
    ui.dialogue.innerHTML = htmlDialogue(dernier.dialogue);
    ui.dialogue._html = null;
    ui.dialogue.scrollTop = ui.dialogue.scrollHeight;
    return;
  }
  if (!appel) {
    ui.infoAppel.textContent = '';
    nbLignesDialogue = -1;
    if (estMR(etat)) {
      ui.infoAppel.textContent = '— File de régulation';
      majHTML(ui.dialogue, htmlFileRegulation());
    } else {
      majHTML(ui.dialogue, '<p class="vide">Aucun appel en cours.</p>');
    }
    return;
  }
  const type = (appel.type === 'contre_appel' ? 'CONTRE-APPEL — ' : appel.type === 'rappel' ? 'RAPPEL — ' : '')
    + (appel.ligne ? `LIGNE ${appel.ligne} — ` : '');
  ui.infoAppel.textContent = `— ${type}${appel.telephone} — ${formatDuree(Date.now() - appel.decrocheA)}`;
  if (appel.dialogue.length === nbLignesDialogue && ui.dialogue.dataset.appel === appel.id) return;
  ui.dialogue.dataset.appel = appel.id;
  nbLignesDialogue = appel.dialogue.length;
  ui.dialogue.innerHTML = htmlDialogue(appel.dialogue);
  ui.dialogue._html = null;
  ui.dialogue.scrollTop = ui.dialogue.scrollHeight;
}

/**
 * Le médecin régulateur prend un appel qui a un bilan (transmis par le CTA,
 * télétransmis par un moyen sur place) : la fiche du patient s'ouvre seule.
 */
function ouvrirBilanPourMR(appel, dossier) {
  if (!estMR(etat) || !appel) { appelVuMR = appel ? appel.id : null; return; }
  if (appel.id === appelVuMR) return;
  appelVuMR = appel.id;
  if (!dossier) return;
  const enAttente = dossier.bilans.find((b) => !b.traite && !b.masque);
  const fiche = Object.keys(dossier.fiches || {})[0];
  if (!enAttente && !fiche) return;
  const vid = (enAttente && enAttente.victimeId) || fiche || 'V1';
  formulaire.afficherOnglet('patient');
  ouvrirFichePatient(dossier.id, vid, 'bilan');
}

$('btn-imprimer').addEventListener('click', () => { if (dossierAffiche) ouvrirImpression(dossierAffiche); });

function renduFormulaire(dossier) {
  const change = (dossier && dossier.id) !== dossierAffiche;
  dossierAffiche = dossier ? dossier.id : null;
  $('btn-imprimer').hidden = !dossier;
  ui.numDossier.textContent = dossier ? `N° ${dossier.numero}` : '';
  formulaire.activer(!!dossier);
  formulaire.remplir(dossier, { force: change });
  if (change && dossier) formulaire.afficherOnglet('recap');
  formulaire.synthese(syntheseDossier(dossier, etat, { formatHeure, LIBELLES_STATUT_DOSSIER }));
}

function renduMoyens(dossier) {
  const numeros = new Map(etat.dossiers.map((d) => [d.id, d.numero]));
  const lieu = dossier && dossier.localisation;
  const seulementDispo = $('seulement-dispo').checked;
  const now = Date.now();

  ui.infoLieu.classList.toggle('alerte', !!dossier && !lieu);
  const precisionLieu = (l) => (l.geoloc === 'approx' ? 'zone approximative'
    : l.geoloc === 'precise' ? 'géolocalisation précise' : l.precision === 'adresse' ? 'adresse précise' : 'centre commune');
  const texteLieu = !dossier ? 'Aucun dossier en cours.'
    : lieu ? `Lieu : ${lieu.libelle} (${precisionLieu(lieu)}) — moyens classés par délai d'arrivée`
      : 'Lieu non localisé : choisissez une adresse ou une commune proposée pour classer et engager les moyens.';
  // Géolocalisation de l'appelant : utilisable pour localiser le dossier.
  const g = dossier && dossier.geoloc;
  const dejaGeoloc = lieu && g && lieu.lat === g.lat && lieu.lon === g.lon;
  const utilisable = g && GEOLOC_RECUE.includes(g.etat);
  const libelleGeoloc = g && (g.etat === 'precise' ? `AML ± ${g.rayon} m (${g.source || 'GPS'})${g.ailleurs ? ', téléphone de l\'appelant' : ''}`
    : g.etat === 'approx' ? `Géoloc. approx. ± ${g.rayon} m` : `Réseau ± ${g.rayon} m`);
  const boutonGeoloc = utilisable && !dejaGeoloc
    ? ` <button type="button" class="btn btn-petit btn-geoloc ${g.etat}" data-geoloc="${dossier.id}" title="Localiser l'intervention sur la position du téléphone de l'appelant">📍 ${libelleGeoloc} — Utiliser</button>`
    : g && g.etat === 'attente' ? ' <span class="geoloc-attente">📍 données de l\'opérateur en attente…</span>' : '';
  // AML attendue (le réseau arrive d'abord), ou absente : le téléphone n'envoie pas sa position.
  const etatAml = g && g.etat === 'reseau' ? (g.aml ? ' <span class="geoloc-attente">AML en attente…</span>' : g.sansAml ? ' <span class="geoloc-attente">pas d\'AML</span>' : '') : '';
  // Adresse de l'abonné (liste d'abonnés de l'opérateur) : pas forcément le lieu de l'appel.
  const ab = utilisable && g.abonne;
  const dejaAbonne = ab && lieu && lieu.lat === ab.lat && lieu.lon === ab.lon;
  const boutonAbonne = !utilisable ? ''
    : ab ? (dejaAbonne ? '' : ` <button type="button" class="btn btn-petit" data-abonne="${dossier.id}" title="Adresse de l'abonné transmise par l'opérateur : ce n'est pas forcément là que se trouve l'appelant">Abonné : ${echapper(`${ab.adresse}, ${ab.commune}`)} — Utiliser</button>`)
      : ' <span class="geoloc-attente">pas d\'adresse d\'abonné</span>';
  const etab = dossier && dossier.etablissement && window.ETABLISSEMENTS
    && window.ETABLISSEMENTS.ETABLISSEMENTS.find((x) => x.id === dossier.etablissement);
  const boutonEtab = etab ? ` <button type="button" class="btn btn-petit btn-etab" data-fiche-etab="${etab.id}" title="Établissement remarquable : accès, personnel, DAE, protocoles">${etab.type === 'EHPAD' ? '🏠' : '🏫'} Fiche ${echapper(etab.nom)}</button>` : '';
  majHTML(ui.infoLieu, `${echapper(texteLieu)}${boutonGeoloc}${etatAml}${boutonAbonne}${boutonEtab}`);

  const lignes = etat.vehicules
    .filter((v) => v.statut !== 'hors_garde')
    .filter((v) => !filtreFamille || familleMoyen(v.type) === filtreFamille)
    .map((v) => {
      const ici = !!dossier && v.dossierId === dossier.id;
      const engageable = STATUTS_ENGAGEABLES.includes(v.statut);
      const delai = lieu && engageable ? delaiArriveeMs(v, lieu, now) : null;
      const km = lieu ? distanceKm(positionVehicule(v, now), lieu) : null;
      // ASSU occupée : engageable plus tard, par sa file d'attente.
      const enFile = !engageable && v.type === 'ASSU' && !['indisponible', 'hors_garde'].includes(v.statut);
      return { v, ici, engageable, enFile, delai, km };
    })
    .filter((x) => x.ici || !seulementDispo || x.engageable || x.enFile);
  // Engagés sur ce dossier d'abord, puis par délai d'arrivée (ou par nom).
  lignes.sort((a, b) => (b.ici - a.ici)
    || (b.engageable - a.engageable)
    || (b.enFile - a.enFile)
    || ((a.v.file || []).length - (b.v.file || []).length)
    || ((a.delai ?? Infinity) - (b.delai ?? Infinity))
    || a.v.nom.localeCompare(b.v.nom));

  majHTML(ui.moyens, lignes.slice(0, 150).map(({ v, ici, engageable, delai, km }) => {
    let action = '';
    let statut = libelleStatutVehicule(v);
    if (v.raison && v.statut === 'indisponible') statut += ` (${v.raison.split(' :')[0].split(',')[0].toUpperCase()})`;
    let arrivee = delai != null ? `${Math.round(delai / 60000)} min` : '';
    if (ici) {
      action = `<button class="btn btn-petit" data-liberer="${v.id}" title="Désengager le moyen">Désengager</button>`;
      if (v.mission && ['alerte', 'en_route'].includes(v.statut)) arrivee = formatHeure(v.mission.arriveeA);
    } else if (engageable) {
      action = `<button class="btn btn-petit" data-engager="${v.id}" ${lieu ? '' : 'disabled'}>Engager</button>`;
    } else if (v.dossierId) {
      statut += ` — ${echapper(numeros.get(v.dossierId) || '')}`;
    }
    // ASSU occupée : file d'attente (elle part dès qu'elle a fini).
    const file = v.file || [];
    if (file.length) statut += ` — ${file.length} en attente`;
    if (v.type === 'ASSU' && !ici && !engageable && dossier && !['indisponible', 'hors_garde'].includes(v.statut)) {
      const dedans = file.some((x) => x.dossierId === dossier.id);
      action = dedans
        ? `<button class="btn btn-petit" data-retirer-file="${v.id}" data-dossier="${dossier.id}" title="Retirer ce dossier de la file d'attente de ${echapper(v.nom)}">⏳ En file — retirer</button>`
        : `<button class="btn btn-petit" data-mettre-en-file="${v.id}" data-dossier="${dossier.id}" ${lieu ? '' : 'disabled'} title="Mettre ce dossier en file d'attente : ${echapper(v.nom)} partira dès la fin de sa mission (le plus urgent d'abord)">⏳ File (${file.length})</button>`;
    }
    return `<tr data-vehicule="${v.id}" class="cliquable ${ici ? 'selection' : ''} ${!engageable && !ici ? 'grise' : ''}">
      <td title="${echapper(v.type)}">${echapper(v.nom)}</td>
      <td class="base" title="${echapper(v.base)}">${echapper(v.base)}</td>
      <td><span class="statut-vehicule ${v.statut}" title="${echapper(v.raison || '')}">${statut}</span></td>
      <td class="eta">${km != null && Number.isFinite(km) ? `${km < 10 ? km.toFixed(1) : Math.round(km)} km` : ''}</td>
      <td class="eta">${arrivee}</td>
      <td class="cellule-action">${action}</td>
    </tr>`;
  }).join(''));
}

// ---- Son ---------------------------------------------------------------

let audio = null;
/** Sonnerie d'appel entrant (plus grave et triple pour une ligne partenaire). */
function sonnerie(partenaire = false) {
  try {
    audio = audio || new AudioContext();
    const t = audio.currentTime;
    (partenaire ? [0, 0.18, 0.36] : [0, 0.25]).forEach((decalage) => {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = 'square'; // bip "vieux PC"
      osc.frequency.value = partenaire ? 620 : 880;
      gain.gain.setValueAtTime(0.0001, t + decalage);
      gain.gain.exponentialRampToValueAtTime(0.06, t + decalage + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + decalage + 0.2);
      osc.connect(gain).connect(audio.destination);
      osc.start(t + decalage);
      osc.stop(t + decalage + 0.22);
    });
  } catch {
    // pas de son disponible : on ignore
  }
}

/** Alarme : l'appelant annonce une aggravation brutale. */
function alarme() {
  try {
    audio = audio || new AudioContext();
    const t = audio.currentTime;
    for (let i = 0; i < 4; i++) {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1200, t + i * 0.22);
      osc.frequency.linearRampToValueAtTime(800, t + i * 0.22 + 0.2);
      gain.gain.setValueAtTime(0.0001, t + i * 0.22);
      gain.gain.exponentialRampToValueAtTime(0.05, t + i * 0.22 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.22 + 0.2);
      osc.connect(gain).connect(audio.destination);
      osc.start(t + i * 0.22);
      osc.stop(t + i * 0.22 + 0.21);
    }
  } catch {
    // pas de son disponible
  }
}

/** Petit bip grave : bilan reçu, message d'erreur. */
function bipBilan() {
  try {
    audio = audio || new AudioContext();
    const t = audio.currentTime;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = 'square';
    osc.frequency.value = 440;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.05, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    osc.connect(gain).connect(audio.destination);
    osc.start(t);
    osc.stop(t + 0.4);
  } catch {
    // pas de son disponible
  }
}

abonner(rendu);
