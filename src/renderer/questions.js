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

  const bouton = (q, classe) => `<button type="button" class="${classe}" data-question="${q.id}"
      title="${echapper(q.texte)}"><span class="coche">✔</span>${echapper(q.label)}</button>`;

  conteneur.classList.add('questions');
  conteneur.innerHTML = `
    <fieldset class="bloc-reflexes">
      <legend>QUESTIONS RÉFLEXES</legend>
      <div class="reflexes">${catalog.QUESTIONS_REFLEXES.map((q) => bouton(q, 'btn btn-reflexe')).join('')}</div>
    </fieldset>
    <div class="bloc-categories">
      <span class="titre-bloc">Catégorie :</span>
      ${catalog.CATEGORIES_QUESTIONS.map((c) => `
        <button type="button" class="btn-categorie" data-categorie="${c.id}">${echapper(c.label)}</button>`).join('')}
    </div>
    <div class="liste-questions enfonce"></div>
    <fieldset class="bloc-consignes">
      <legend>CONSIGNES À L'APPELANT</legend>
      <div class="consignes">${catalog.CONSIGNES.map((c) => `<button type="button" class="btn btn-consigne"
        data-consigne="${c.id}" title="${echapper(c.texte)}"><span class="coche">✔</span>${echapper(c.label)}</button>`).join('')}</div>
    </fieldset>`;

  const liste = conteneur.querySelector('.liste-questions');

  function afficherCategorie(id) {
    categorieActive = id;
    const cat = catalog.CATEGORIES_QUESTIONS.find((c) => c.id === id);
    conteneur.querySelectorAll('[data-categorie]').forEach((b) => b.classList.toggle('actif', b.dataset.categorie === id));
    liste.innerHTML = cat.questions.map((q) => bouton(q, 'question-ligne')).join('');
    majMarques();
  }

  function majMarques() {
    conteneur.querySelectorAll('[data-question]').forEach((b) => {
      b.classList.toggle('posee', posees.includes(b.dataset.question));
    });
    // Nombre de questions déjà posées par catégorie.
    catalog.CATEGORIES_QUESTIONS.forEach((c) => {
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
    const c = e.target.closest('[data-consigne]');
    if (c && !c.disabled) onConsigne(c.dataset.consigne);
    return undefined;
  });

  afficherCategorie(categorieActive);

  return {
    /** Active les questions si un appel est en ligne, coche celles déjà posées. */
    maj(appel) {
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
