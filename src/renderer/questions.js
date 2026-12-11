// Panneau d'interrogatoire, partagé par la fenêtre de prise d'appel et
// la fenêtre « dossier » : catégories (les questions réflexes en tête, en
// rouge), questions, consignes à donner à l'appelant (gestes de secours,
// conduite à tenir) et, dans un bloc à part, renseigner / réorienter.
/* global document, echapper */

/**
 * @param {HTMLElement} conteneur
 * @param {object} catalog
 * @param {(questionId: string) => void} onPoser
 * @param {(consigneId: string) => void} [onConsigne]
 * @param {object} [o]
 * @param {HTMLElement} [o.consignesDans]  conteneur des consignes (par défaut sous les questions)
 * @param {HTMLElement} [o.orienterDans]  conteneur du bloc « Renseigner / réorienter »
 * @param {HTMLElement} [o.reflexesDans]  conteneur des questions réflexes en boutons (ARM) ;
 *   pour le MR (voir modeMR), elles restent la première catégorie
 */
function creerQuestions(conteneur, catalog, onPoser, onConsigne = () => {}, {
  consignesDans = null, orienterDans = null, reflexesDans = null,
} = {}) {
  // Les questions réflexes forment la première catégorie (déjà posées en
  // général par l'ARM, mais gardées sous la main).
  const REFLEXES = 'reflexes';
  const categories = [{ id: REFLEXES, label: 'RÉFLEXES', questions: catalog.QUESTIONS_REFLEXES }, ...catalog.CATEGORIES_QUESTIONS];
  let categorieActive = REFLEXES;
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
    <div class="bloc-categories">
      <span class="titre-bloc">Catégorie :</span>
      <button type="button" class="btn-categorie categorie-precisions" data-categorie="${PRECISIONS}" hidden
        title="Questions propres à la situation de cet appel">★ SITUATION PRÉCISE</button>
      ${categories.map((c) => `
        <button type="button" class="btn-categorie${c.id === REFLEXES ? ' categorie-reflexes' : ''}" data-categorie="${c.id}"
          ${c.id === REFLEXES ? 'title="Questions réflexes : conscience, respiration, saignement, sexe, âge"' : ''}>${echapper(c.label)}</button>`).join('')}
    </div>
    <div class="liste-questions enfonce"></div>`;
  const htmlConsignes = `<fieldset class="bloc-consignes">
      <legend>CONSIGNES À L'APPELANT</legend>
      <div class="consignes">${catalog.CONSIGNES.filter((c) => !c.groupe).map((c) => boutonConsigne(c, '')).join('')}</div>
    </fieldset>`;
  const htmlOrienter = `<fieldset class="bloc-consignes bloc-orienter">
      <legend title="Pharmacie ou médecin de garde, 17, 115, ligne d'écoute… pour les appels qui ne relèvent pas des secours">RENSEIGNER / RÉORIENTER</legend>
      <div class="consignes">${catalog.CONSIGNES.filter((c) => c.groupe === 'orienter').map((c) => boutonConsigne(c, 'btn-orienter')).join('')}</div>
    </fieldset>`;
  // ARM : questions réflexes en gros boutons, sous « Renseigner / réorienter ».
  const htmlReflexes = `<fieldset class="bloc-reflexes">
      <legend>QUESTIONS RÉFLEXES</legend>
      <div class="reflexes">${catalog.QUESTIONS_REFLEXES.map((q) => bouton(q, 'btn btn-reflexe')).join('')}</div>
    </fieldset>`;
  // Consignes, réorientation, réflexes : dans leurs propres conteneurs s'il y en a.
  const zones = [conteneur];
  for (const [cible, html] of [[consignesDans, htmlConsignes], [orienterDans, htmlOrienter], [reflexesDans, htmlReflexes]]) {
    if (!html || (html === htmlReflexes && !cible)) continue;
    if (cible) {
      cible.insertAdjacentHTML('beforeend', html);
      cible.classList.add('questions', 'questions-annexe');
      zones.push(cible);
    } else conteneur.insertAdjacentHTML('beforeend', html);
  }
  const toutes = (sel) => zones.flatMap((z) => [...z.querySelectorAll(sel)]);

  const liste = conteneur.querySelector('.liste-questions');

  function afficherCategorie(id) {
    if (id === PRECISIONS && !precisions.length) id = mr === false ? catalog.CATEGORIES_QUESTIONS[0].id : REFLEXES;
    categorieActive = id;
    if (id === PRECISIONS) conteneur.querySelector(`[data-categorie="${PRECISIONS}"]`).classList.remove('nouveau');
    const questionsCat = id === PRECISIONS ? precisions
      : categories.find((c) => c.id === id).questions;
    conteneur.querySelectorAll('[data-categorie]').forEach((b) => b.classList.toggle('actif', b.dataset.categorie === id));
    liste.innerHTML = questionsCat.map((q) => bouton(q, 'question-ligne')).join('');
    liste.querySelectorAll('[data-question]').forEach((b) => { b.disabled = conteneur.classList.contains('inactif'); });
    majMarques();
  }

  function majMarques() {
    toutes('[data-question]').forEach((b) => {
      b.classList.toggle('posee', posees.includes(b.dataset.question));
    });
    // Nombre de questions déjà posées par catégorie.
    [...categories, { id: PRECISIONS, questions: precisions }].forEach((c) => {
      const b = conteneur.querySelector(`[data-categorie="${c.id}"]`);
      const n = c.questions.filter((q) => posees.includes(q.id)).length;
      b.dataset.n = n ? `${n}/${c.questions.length}` : '';
    });
  }

  const surClic = (e) => {
    const cat = e.target.closest('[data-categorie]');
    if (cat) return afficherCategorie(cat.dataset.categorie);
    const q = e.target.closest('[data-question]');
    if (q && !q.disabled) onPoser(q.dataset.question);
    const c = e.target.closest('[data-consigne]');
    if (c && !c.disabled) onConsigne(c.dataset.consigne);
    return undefined;
  };
  zones.forEach((z) => z.addEventListener('click', surClic));

  afficherCategorie(categorieActive);

  // Mode MR : réflexes dans les catégories (sous la réorientation, il y a les
  // décisions médicales) ; mode ARM : réflexes en boutons, catégorie masquée.
  let mr = null;
  function modeMR(oui) {
    oui = !!oui || !reflexesDans;
    if (oui === mr) return;
    mr = oui;
    const bloc = reflexesDans && reflexesDans.querySelector('.bloc-reflexes');
    if (bloc) bloc.hidden = mr;
    conteneur.querySelector(`[data-categorie="${REFLEXES}"]`).hidden = !mr;
    if (!mr && categorieActive === REFLEXES) afficherCategorie(catalog.CATEGORIES_QUESTIONS[0].id);
    else if (mr && categorieActive !== PRECISIONS) afficherCategorie(REFLEXES);
  }
  modeMR(false);

  return {
    modeMR,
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
      zones.forEach((z) => z.classList.toggle('inactif', !appel));
      toutes('[data-question], [data-consigne]').forEach((b) => { b.disabled = !appel; });
      if (nouvelles.join() !== posees.join()) {
        posees = nouvelles.slice();
        majMarques();
      }
      const donnees = appel ? appel.consignesDonnees || [] : [];
      if (donnees.join() !== consignes.join()) {
        consignes = donnees.slice();
        toutes('[data-consigne]').forEach((b) => {
          b.classList.toggle('posee', consignes.includes(b.dataset.consigne));
        });
      }
    },
  };
}
