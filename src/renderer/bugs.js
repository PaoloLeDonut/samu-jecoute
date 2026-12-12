// Petits « bugs » du vieux progiciel, pour le réalisme (désactivables dans
// les Réglages). Rien n'est réellement perdu : la partie continue, on reprend
// où on en était.
//
// - bouton qui reste enfoncé et qu'il faut recliquer ;
// - fenêtres d'erreur : « Erreur clé d'identification », session expirée,
//   imprimante, mémoire insuffisante ;
// - logiciel figé quelques secondes (sablier, « Pas de réponse ») ;
// - artefact d'affichage (zone grise qui ne se redessine pas).
//
// Les erreurs du « serveur » (fenêtres et gel) sont partagées entre les
// fenêtres du jeu : elles s'ouvrent sur les deux écrans en même temps, et
// cliquer dans l'une agit aussi dans l'autre.
//
// Ce qui se dit à l'oral (questions d'interrogatoire, réflexes, consignes,
// renseigner / réorienter) n'est jamais touché : ni bouton coincé, ni bloqué
// par une fenêtre d'erreur ou un gel.
/* global window, document, REGLAGES */

(() => {
  const debut = Date.now();
  // Pas de bug dans les premières minutes (le temps de s'installer).
  const actif = () => REGLAGES && REGLAGES.bugs && Date.now() - debut > 180000;
  const hasard = (min, max) => min + Math.random() * (max - min);

  /** Boutons « à l'oral » : jamais de bug dessus. */
  const ORAL = '[data-question], [data-consigne], .btn-categorie, .questions button, .questions-annexe button';
  const oral = (el) => !!(el && el.closest && el.closest(ORAL));

  // ---- Synchronisation entre fenêtres ------------------------------------------
  const canal = typeof BroadcastChannel === 'function' ? new BroadcastChannel('regul15-bugs') : null;
  const diffuser = (message) => { if (canal) canal.postMessage(message); };

  // ---- Fenêtres d'erreur ----------------------------------------------------------
  /** Fenêtres ouvertes, par type de bug. */
  const ouvertes = new Map();
  let gelJusquA = 0;
  const bloque = () => ouvertes.size > 0 || Date.now() < gelJusquA;

  const MODELES = {
    cle: (p) => ({
      titre: 'REGUL15 — Erreur',
      corps: `<span class="icone-erreur">⚠</span> Erreur clé d'identification (${p.code}) - Cliquez pour réessayer`,
      boutons: [['reessayer', 'Réessayer']],
      attente: 'Connexion au serveur CRRA-PROD01…',
    }),
    session: () => ({
      titre: 'REGUL15 — Sécurité',
      corps: `<span class="icone-erreur">🔒</span><div>Votre session a expiré (inactivité ou jeton invalide).<br>
        Veuillez ressaisir votre mot de passe :<br><input type="password" class="champ-bug" data-mdp-bug autocomplete="off"></div>`,
      boutons: [['valider', 'OK']],
      attente: 'Vérification des droits (annuaire CRRA)…',
    }),
    imprimante: (p) => ({
      titre: 'Gestionnaire d\'impression',
      corps: `<span class="icone-erreur">🖨</span><div>Impossible d'imprimer sur \\\\SRV-CRRA\\${p.imprimante} :<br>${p.raison}.<br>
        Le document « Dossier de régulation » a été mis en file d'attente.</div>`,
      boutons: [['fermer', 'OK']],
    }),
    memoire: () => ({
      titre: 'REGUL15.EXE',
      corps: `<span class="icone-erreur">ⓘ</span><div>Mémoire virtuelle insuffisante.<br>
        Windows augmente la taille du fichier d'échange. Pendant cette opération,
        certaines requêtes peuvent être refusées.</div>`,
      boutons: [['fermer', 'OK']],
    }),
  };

  function ouvrir(type, params, local) {
    if (ouvertes.has(type)) return;
    const m = MODELES[type](params);
    const fond = document.createElement('div');
    fond.className = `fond-bug bug-${type}`;
    fond.innerHTML = `<div class="modale fenetre-xp fenetre-bug">
      <div class="titre-modale">${m.titre}</div>
      <div class="corps-modale">${m.corps}</div>
      <div class="boutons-modale">${m.boutons.map(([action, label]) => `<button type="button" class="btn" data-bug-action="${action}">${label}</button>`).join('')}</div>
    </div>`;
    // Décalées les unes des autres (style posé par le script : permis par la CSP).
    fond.querySelector('.fenetre-bug').style.marginTop = `${params.decalage || 0}px`;
    document.body.appendChild(fond);
    ouvertes.set(type, { fond, modele: m });
    fond.addEventListener('click', (e) => {
      const b = e.target.closest('[data-bug-action]');
      if (!b) return;
      const action = b.dataset.bugAction;
      if (action === 'valider') {
        const mdp = fond.querySelector('[data-mdp-bug]');
        if (mdp && !mdp.value) { mdp.classList.add('erreur'); mdp.focus(); return; }
      }
      // L'attente est tirée ici et partagée : les deux fenêtres se ferment ensemble.
      const delai = m.attente ? Math.round(hasard(1200, 2700)) : 0;
      agir(type, delai);
      diffuser({ quoi: 'agir', type, delai });
    });
    const champ = fond.querySelector('input');
    if (champ) setTimeout(() => champ.focus(), 50);
    if (local) diffuser({ quoi: 'ouvrir', type, params });
  }

  function agir(type, delai) {
    const o = ouvertes.get(type);
    if (!o) return;
    if (!delai) { fermer(type); return; }
    o.fond.querySelector('.corps-modale').innerHTML = `<span class="icone-attente">⌛</span> ${o.modele.attente}`;
    o.fond.querySelector('.boutons-modale').hidden = true;
    o.fond.classList.add('attente-bug');
    setTimeout(() => fermer(type), delai);
  }

  function fermer(type) {
    const o = ouvertes.get(type);
    if (o) o.fond.remove();
    ouvertes.delete(type);
  }

  /** Clic dans le logiciel pendant une fenêtre d'erreur : refusé, la fenêtre « clignote » (comme sous Windows). */
  function clignoter() {
    for (const { fond } of ouvertes.values()) {
      const f = fond.querySelector('.fenetre-bug');
      f.classList.remove('clignote-bug');
      void f.offsetWidth;
      f.classList.add('clignote-bug');
    }
  }

  // ---- Logiciel figé --------------------------------------------------------------
  function geler(duree, local) {
    gelJusquA = Math.max(gelJusquA, Date.now() + duree);
    document.body.classList.add('gel-bug');
    const titre = document.querySelector('.barre-titre .operateur');
    if (titre && !document.querySelector('.pas-de-reponse')) titre.insertAdjacentHTML('afterend', '<span class="pas-de-reponse">(Pas de réponse)</span>');
    // Au bout d'un moment, la fenêtre « blanchit » comme sous Windows.
    setTimeout(() => { if (Date.now() < gelJusquA) document.body.classList.add('gel-bug-blanc'); }, Math.min(1500, duree / 2));
    setTimeout(() => {
      if (Date.now() < gelJusquA - 50) return;
      document.body.classList.remove('gel-bug', 'gel-bug-blanc');
      document.querySelectorAll('.pas-de-reponse').forEach((x) => x.remove());
    }, duree + 20);
    if (local) diffuser({ quoi: 'geler', duree });
  }

  // Pendant une fenêtre d'erreur ou un gel : le logiciel ne répond plus,
  // sauf ce qui se dit à l'oral (et la fenêtre d'erreur elle-même).
  for (const type of ['pointerdown', 'mousedown', 'click', 'dblclick', 'contextmenu']) {
    document.addEventListener(type, (e) => {
      if (!bloque()) return;
      const t = e.target;
      if ((t.closest && t.closest('.fenetre-bug')) || oral(t)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (type === 'pointerdown' && ouvertes.size) clignoter();
    }, true);
  }
  document.addEventListener('keydown', (e) => {
    if (!bloque()) return;
    if (e.target.closest && e.target.closest('.fenetre-bug')) {
      if (e.key === 'Enter') {
        const b = e.target.closest('.fenetre-bug').querySelector('[data-bug-action]');
        if (b) b.click();
      }
      return;
    }
    // Les champs de saisie libre (questions, notes de l'appel) restent utilisables.
    if (e.target.matches && e.target.matches('input, textarea') && oral(e.target)) return;
    if (Date.now() < gelJusquA || ouvertes.size) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);

  // ---- Artefact d'affichage (local à cette fenêtre) -------------------------------
  function artefact() {
    const panneaux = [...document.querySelectorAll('.panneau')].filter((p) => p.offsetWidth > 100 && p.offsetHeight > 80);
    if (!panneaux.length) return;
    const r = panneaux[Math.floor(Math.random() * panneaux.length)].getBoundingClientRect();
    const el = document.createElement('div');
    el.className = 'artefact-bug';
    const w = hasard(0.3, 0.8) * r.width;
    const h = hasard(0.15, 0.5) * r.height;
    Object.assign(el.style, {
      left: `${r.left + Math.random() * (r.width - w)}px`, top: `${r.top + Math.random() * (r.height - h)}px`, width: `${w}px`, height: `${h}px`,
    });
    document.body.appendChild(el);
    setTimeout(() => el.remove(), hasard(500, 1600));
  }

  // ---- Bouton qui reste enfoncé -----------------------------------------------
  let colle = null; // { cle, restants, jusquA }

  const cleBouton = (b) => `${b.id}|${b.textContent.trim()}|${JSON.stringify(b.dataset)}`;

  document.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('button.btn, button.btn-petit');
    if (!b || b.disabled || oral(b) || b.closest('.panneau-reglages, .modale-fond, .fond-bug')) return;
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

  // ---- Déclencheurs ---------------------------------------------------------------
  const IMPRIMANTES = ['IMP-REGUL-02', 'IMP-CRRA-01', 'HP-LJ4250-SAMU'];
  const RAISONS = ['bac papier vide', 'bourrage papier (bac 2)', 'l\'imprimante ne répond pas', 'toner presque vide, impression suspendue'];
  const declencher = {
    cle: () => ouvrir('cle', { code: Math.random() < 0.7 ? '0x8004210B' : '0x80070005' }, true),
    session: () => ouvrir('session', { decalage: 20 }, true),
    imprimante: () => ouvrir('imprimante', {
      imprimante: IMPRIMANTES[Math.floor(Math.random() * IMPRIMANTES.length)],
      raison: RAISONS[Math.floor(Math.random() * RAISONS.length)],
      decalage: -30,
    }, true),
    memoire: () => ouvrir('memoire', { decalage: 40 }, true),
    gel: () => geler(Math.round(hasard(2000, 5500)), true),
    artefact,
  };

  canal && canal.addEventListener('message', (e) => {
    const m = e.data || {};
    if (m.quoi === 'ouvrir' && MODELES[m.type]) ouvrir(m.type, m.params || {}, false);
    else if (m.quoi === 'agir') agir(m.type, m.delai);
    else if (m.quoi === 'geler') geler(m.duree, false);
  });

  // Chaque fenêtre tire au sort toutes les 30 s ; les bugs partagés
  // s'affichant partout, les chances sont réparties entre les deux fenêtres.
  // En moyenne : erreur de clé ~1 fois / 30 min, gel ~1 fois / 25 min,
  // imprimante ~1 fois / heure, session et mémoire plus rares.
  const CHANCES = { cle: 1 / 120, gel: 1 / 100, imprimante: 1 / 240, session: 1 / 400, memoire: 1 / 500, artefact: 1 / 60 };
  setInterval(() => {
    if (!actif() || bloque() || document.hidden) return;
    for (const [type, p] of Object.entries(CHANCES)) {
      if (Math.random() < p) { declencher[type](); return; }
    }
  }, 30000);

  window.BUGS = {
    erreurCle: (force = false) => { if (force || actif()) declencher.cle(); },
    declencher: (type) => declencher[type] && declencher[type](),
  };
})();
