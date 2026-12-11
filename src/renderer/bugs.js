// Petits « bugs » du vieux progiciel, pour le réalisme (désactivables dans
// les Réglages) : un bouton qui reste enfoncé et qu'il faut recliquer, une
// fenêtre d'erreur « Erreur clé d'identification ». Rien n'est réellement
// perdu : la partie continue, on reprend où on en était.
/* global window, document, REGLAGES */

(() => {
  const debut = Date.now();
  // Pas de bug dans les premières minutes (le temps de s'installer).
  const actif = () => REGLAGES && REGLAGES.bugs && Date.now() - debut > 180000;

  // ---- Bouton qui reste enfoncé -----------------------------------------------
  let colle = null; // { cle, restants, jusquA }

  const cleBouton = (b) => `${b.id}|${b.textContent.trim()}|${JSON.stringify(b.dataset)}`;

  document.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('button.btn, button.btn-reflexe, button.question-ligne, button.btn-consigne');
    if (!b || b.disabled || b.closest('.panneau-reglages, .modale-fond, .erreur-cle')) return;
    const cle = cleBouton(b);
    if (colle && colle.cle === cle && Date.now() < colle.jusquA) {
      if (colle.restants > 0) {
        colle.restants -= 1;
        e.preventDefault();
        e.stopImmediatePropagation();
        b.classList.add('bug-enfonce');
        return;
      }
      // Ce clic passe : le bouton « se décoince ».
      b.classList.remove('bug-enfonce');
      colle = null;
      return;
    }
    if (!actif() || Math.random() >= 0.03) return;
    colle = { cle, restants: Math.random() < 0.5 ? 1 : 2, jusquA: Date.now() + 20000 };
    e.preventDefault();
    e.stopImmediatePropagation();
    b.classList.add('bug-enfonce');
    setTimeout(() => b.classList.remove('bug-enfonce'), 20000);
  }, true);
  // Le clic qui suit un pointerdown avalé est avalé aussi.
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button.bug-enfonce');
    if (b && colle && colle.cle === cleBouton(b)) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  }, true);

  // ---- « Erreur clé d'identification » --------------------------------------------
  let fenetre = null;

  function erreurCle(force = false) {
    if (fenetre || (!force && !actif())) return;
    fenetre = document.createElement('div');
    fenetre.className = 'modale-fond erreur-cle';
    fenetre.innerHTML = `<div class="modale fenetre-xp">
      <div class="titre-modale">REGUL15 — Erreur</div>
      <div class="corps-modale"><span class="icone-erreur">⚠</span>
        Erreur clé d'identification (0x8004210B) - Cliquez pour réessayer</div>
      <div class="boutons-modale"><button type="button" class="btn" data-reessayer>Réessayer</button></div>
    </div>`;
    document.body.appendChild(fenetre);
    fenetre.querySelector('[data-reessayer]').addEventListener('click', () => {
      fenetre.querySelector('.corps-modale').innerHTML = '<span class="icone-attente">⌛</span> Connexion au serveur CRRA-PROD01…';
      fenetre.querySelector('.boutons-modale').hidden = true;
      setTimeout(() => { if (fenetre) fenetre.remove(); fenetre = null; }, 1200 + Math.random() * 1500);
    });
  }

  // En moyenne une fois toutes les 30 minutes de jeu (et par fenêtre).
  setInterval(() => { if (Math.random() < 1 / 60) erreurCle(); }, 30000);
  window.BUGS = { erreurCle };
})();
