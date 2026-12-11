// Panneau d'interrogatoire, partagé par la fenêtre de prise d'appel et
// la fenêtre « dossier » : questions réflexes, catégories, questions, et
// consignes à donner à l'appelant (gestes de secours, conduite à tenir).
/* global document, echapper */

/**
 * @param {HTMLElement} conteneur
 * @param {object} catalog
 * @param {(questionId: string) => void} onPoser
 * @param {(consigneId: string) => void} [onConsigne]
 */
function creerQuestions(conteneur, catalog, onPoser, onConsigne = () => {}) {
  let categorieActive = catalog.CATEGORIES_QUESTIONS[0].id;
  let posees = [];
  let consignes = [];
  // Questions de « situation précise » de l'appel en cours (onglet à part).
  let precisions = [];
  let clePrecisions = '';
  const PRECISIONS = 'precisions';

  const bouton = (q, classe) => `<button type="button" class="${classe}" data-question="${q.id}"
      title="${echapper(q.texte)}"><span class="coche">✔</span>${echapper(q.label)}</button>`;

  const boutonConsigne = (c, classe) => `<button type="button" class="btn btn-consigne ${classe}"
        data-consigne="${c.id}" title="${echapper(c.texte)}"><span class="coche">✔</span>${echapper(c.label)}</button>`;

  conteneur.classList.add('questions');
  conteneur.innerHTML = `
    <fieldset class="bloc-reflexes">
      <legend>QUESTIONS RÉFLEXES</legend>
      <div class="reflexes">${catalog.QUESTIONS_REFLEXES.map((q) => bouton(q, 'btn btn-reflexe')).join('')}</div>
    </fieldset>
    <div class="bloc-categories">
      <span class="titre-bloc">Catégorie :</span>
      <button type="button" class="btn-categorie categorie-precisions" data-categorie="${PRECISIONS}" hidden
        title="Questions propres à la situation de cet appel">★ SITUATION PRÉCISE</button>
      ${catalog.CATEGORIES_QUESTIONS.map((c) => `
        <button type="button" class="btn-categorie" data-categorie="${c.id}">${echapper(c.label)}</button>`).join('')}
    </div>
    <div class="liste-questions enfonce"></div>
    <fieldset class="bloc-consignes">
      <legend><button type="button" class="onglet-consignes actif" data-onglet-consignes="gestes">CONSIGNES À L'APPELANT</button>
        <button type="button" class="onglet-consignes onglet-orienter" data-onglet-consignes="orienter"
          title="Pharmacie ou médecin de garde, 17, 115, ligne d'écoute… pour les appels qui ne relèvent pas des secours">RENSEIGNER / RÉORIENTER</button></legend>
      <div class="consignes" data-groupe="gestes">${catalog.CONSIGNES.filter((c) => !c.groupe).map((c) => boutonConsigne(c, '')).join('')}</div>
      <div class="consignes" data-groupe="orienter" hidden>${catalog.CONSIGNES.filter((c) => c.groupe === 'orienter').map((c) => boutonConsigne(c, 'btn-orienter')).join('')}</div>
    </fieldset>`;

  const liste = conteneur.querySelector('.liste-questions');

  function afficherCategorie(id) {
    if (id === PRECISIONS && !precisions.length) id = catalog.CATEGORIES_QUESTIONS[0].id;
    categorieActive = id;
    if (id === PRECISIONS) conteneur.querySelector(`[data-categorie="${PRECISIONS}"]`).classList.remove('nouveau');
    const questionsCat = id === PRECISIONS ? precisions
      : catalog.CATEGORIES_QUESTIONS.find((c) => c.id === id).questions;
    conteneur.querySelectorAll('[data-categorie]').forEach((b) => b.classList.toggle('actif', b.dataset.categorie === id));
    liste.innerHTML = questionsCat.map((q) => bouton(q, 'question-ligne')).join('');
    liste.querySelectorAll('[data-question]').forEach((b) => { b.disabled = conteneur.classList.contains('inactif'); });
    majMarques();
  }

  function majMarques() {
    conteneur.querySelectorAll('[data-question]').forEach((b) => {
      b.classList.toggle('posee', posees.includes(b.dataset.question));
    });
    // Nombre de questions déjà posées par catégorie.
    [...catalog.CATEGORIES_QUESTIONS, { id: PRECISIONS, questions: precisions }].forEach((c) => {
      const b = conteneur.querySelector(`[data-categorie="${c.id}"]`);
      const n = c.questions.filter((q) => posees.includes(q.id)).length;
      b.dataset.n = n ? `${n}/${c.questions.length}` : '';
    });
  }

  conteneur.addEventListener('click', (e) => {
    const cat = e.target.closest('[data-categorie]');
    if (cat) return afficherCategorie(cat.dataset.categorie);
    const q = e.target.closest('[data-question]');
    if (q && !q.disabled) onPoser(q.dataset.question);
    const o = e.target.closest('[data-onglet-consignes]');
    if (o) {
      conteneur.querySelectorAll('[data-onglet-consignes]').forEach((b) => b.classList.toggle('actif', b === o));
      conteneur.querySelectorAll('.consignes[data-groupe]').forEach((g) => { g.hidden = g.dataset.groupe !== o.dataset.ongletConsignes; });
      return;
    }
    const c = e.target.closest('[data-consigne]');
    if (c && !c.disabled) onConsigne(c.dataset.consigne);
    return undefined;
  });

  afficherCategorie(categorieActive);

  return {
    /** Active les questions si un appel est en ligne, coche celles déjà posées. */
    maj(appel) {
      // Onglet « situation précise » : seulement si l'appel en a.
      const prec = (appel && appel.precisions) || [];
      const cle = `${appel ? appel.id : ''}|${prec.map((p) => p.id).join()}`;
      if (cle !== clePrecisions) {
        clePrecisions = cle;
        precisions = prec;
        const b = conteneur.querySelector(`[data-categorie="${PRECISIONS}"]`);
        b.hidden = !prec.length;
        b.classList.toggle('nouveau', !!prec.length);
        if (categorieActive === PRECISIONS || !prec.length) afficherCategorie(categorieActive);
      }
      const nouvelles = appel ? appel.questionsPosees : [];
      conteneur.classList.toggle('inactif', !appel);
      conteneur.querySelectorAll('[data-question], [data-consigne]').forEach((b) => { b.disabled = !appel; });
      if (nouvelles.join() !== posees.join()) {
        posees = nouvelles.slice();
        majMarques();
      }
      const donnees = appel ? appel.consignesDonnees || [] : [];
      if (donnees.join() !== consignes.join()) {
        consignes = donnees.slice();
        conteneur.querySelectorAll('[data-consigne]').forEach((b) => {
          b.classList.toggle('posee', consignes.includes(b.dataset.consigne));
        });
      }
    },
  };
}
