// Fenêtre « fiche patient » (BILAN / DÉCISION MÉDICALE) : une vraie fenêtre,
// comme celle d'un dossier (déplaçable par sa barre de titre, réduire,
// agrandir, fermer). Le contenu est celui de patient.js, en pleine fenêtre.
/* global window, document, abonner, ouvrirFichePatient, majFichePatient, fichePatient, modalePatient */

const api = window.samu;
const params = new URLSearchParams(window.location.search);

document.querySelector('.controles-fenetre').addEventListener('click', (e) => {
  const b = e.target.closest('[data-fenetre]');
  if (!b) return;
  if (b.dataset.fenetre === 'fermer') { modalePatient.querySelector('.modale')._fermer(); return; }
  api.controleFenetre(b.dataset.fenetre);
});
document.querySelector('.barre-titre-xp').addEventListener('dblclick', (e) => {
  if (!e.target.closest('.controles-fenetre')) api.controleFenetre('agrandir');
});
api.onFenetre((etatFenetre) => {
  const b = document.querySelector('[data-fenetre="agrandir"]');
  b.textContent = etatFenetre === 'agrandie' ? '❐' : '□';
  b.title = etatFenetre === 'agrandie' ? 'Restaurer' : 'Agrandir';
});
// Fenêtre déjà ouverte, on redemande un onglet (BILAN ou DÉCISION MÉDICALE).
api.onFicheVue((vue) => {
  fichePatient.vue = vue;
  if (window.__etatPatient) majFichePatient(window.__etatPatient);
});

ouvrirFichePatient(params.get('id'), params.get('patient') || 'V1', params.get('vue') || 'bilan');

abonner((etat) => {
  majFichePatient(etat);
  const titre = modalePatient.querySelector('[data-titre-fiche]').textContent;
  if (titre) {
    document.getElementById('titre-fiche').textContent = titre;
    document.title = `REGUL15 - ${titre}`;
  }
});
