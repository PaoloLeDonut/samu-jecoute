// Formulaire du dossier de régulation, partagé par la fenêtre de prise
// d'appel et la fenêtre « dossier ». Construit à partir de la description
// envoyée par le moteur (catalog.ONGLETS_DOSSIER).
/* global document, echapper, reparerAccents, gererClicBilan, majHTMLOrientation */

/** Met en minuscules et retire les accents, pour la recherche. */
function normaliser(texte) {
  return reparerAccents(String(texte)).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

/**
 * Motifs dont le libellé (ou les mots-clés associés) contient tous les
 * mots tapés. Les motifs dont le libellé lui-même correspond passent devant.
 */
function filtrerMotifs(motifs, saisie, synonymes = {}) {
  const mots = normaliser(saisie).split(/[\s,'’-]+/).filter(Boolean);
  if (!mots.length) return motifs.slice();
  const libelle = [];
  const parSynonyme = [];
  for (const m of motifs) {
    const n = normaliser(m);
    const complet = `${n} ${normaliser(synonymes[m] || '')}`;
    if (mots.every((mot) => n.includes(mot))) libelle.push(m);
    else if (mots.every((mot) => complet.includes(mot))) parSynonyme.push(m);
  }
  return [...libelle, ...parSynonyme];
}

/**
 * Liste de propositions sous un champ de saisie (motifs, communes, adresses).
 * @param {HTMLInputElement} input
 * @param {HTMLElement} liste  élément de la liste déroulante
 * @param {object} o
 * @param {(texte: string) => Array|Promise<Array>} o.chercher  renvoie
 *   des propositions { label, detail? }
 * @param {(prop: object) => void} o.onChoix
 * @param {number} [o.delai] délai avant recherche (ms), pour les recherches en ligne
 * @param {boolean} [o.surFocus] ouvrir la liste dès l'entrée dans le champ
 */
function brancherCombo(input, liste, { chercher, onChoix, delai = 0, surFocus = true }) {
  let props = [];
  let index = 0;
  let requete = 0;
  let minuterie = null;

  function afficher(resultats, attente = false) {
    props = resultats;
    index = 0;
    if (document.activeElement !== input) return;
    liste.innerHTML = attente ? '<div class="motif-aucun">Recherche…</div>'
      : props.length
        ? props.map((p, i) => `<div class="motif-option ${i === 0 ? 'survol' : ''}" data-i="${i}">${echapper(p.label)}${p.detail ? ` <small>${echapper(p.detail)}</small>` : ''}</div>`).join('')
        : '<div class="motif-aucun">Aucune proposition</div>';
    liste.hidden = false;
  }
  function ouvrir() {
    const n = ++requete;
    clearTimeout(minuterie);
    const lancer = () => Promise.resolve(chercher(input.value)).then((r) => {
      if (n === requete) afficher(r || []);
    });
    if (delai) {
      if (input.value.trim().length < 3) { liste.hidden = true; return; }
      afficher([], true);
      minuterie = setTimeout(lancer, delai);
    } else lancer();
  }
  function fermer() { liste.hidden = true; requete += 1; clearTimeout(minuterie); }
  function choisir(p) { fermer(); onChoix(p); }
  function surligner(i) {
    index = Math.max(0, Math.min(props.length - 1, i));
    liste.querySelectorAll('.motif-option').forEach((o, j) => o.classList.toggle('survol', j === index));
    const el = liste.querySelector('.survol');
    if (el) el.scrollIntoView({ block: 'nearest' });
  }

  input.addEventListener('input', ouvrir);
  if (surFocus) input.addEventListener('focus', ouvrir);
  input.addEventListener('keydown', (e) => {
    if (liste.hidden) { if (e.key === 'ArrowDown') ouvrir(); return; }
    if (e.key === 'ArrowDown') { surligner(index + 1); e.preventDefault(); }
    if (e.key === 'ArrowUp') { surligner(index - 1); e.preventDefault(); }
    if (e.key === 'Enter') {
      e.preventDefault();
      if (props[index]) choisir(props[index]);
    }
    if (e.key === 'Escape') fermer();
  });
  // "mousedown" : on choisit avant que la saisie ne perde le focus.
  liste.addEventListener('mousedown', (e) => {
    const o = e.target.closest('.motif-option');
    if (o) { e.preventDefault(); choisir(props[Number(o.dataset.i)]); }
  });
  input.addEventListener('blur', fermer);
}

/**
 * @param {HTMLElement} conteneur
 * @param {object} catalog  catalogue reçu du moteur
 * @param {object} opts
 * @param {(champ: string, valeur: string, immediat: boolean) => void} opts.onSaisie
 * @param {Array} [opts.communes] communes de l'Hérault { nom, cp, lat, lon }
 * @param {(texte: string, options?: {commune?: string}) => Promise<Array>} [opts.chercherAdresses]
 * @param {(lieu: object) => void} [opts.onLocaliser] adresse ou commune
 *   choisie dans les propositions : { adresse?, commune, lat, lon, precision }
 */
function creerFormulaire(conteneur, catalog, {
  onSaisie, communes = [], chercherAdresses = null, onLocaliser = () => {},
}) {
  let ongletActif = catalog.ONGLETS_DOSSIER[0].id;
  let actif = false;
  const prefixe = `f${Math.random().toString(36).slice(2, 7)}`;

  const optionsListe = (nom) => '<option value=""></option>'
    + (catalog[nom] || []).map((o) => `<option>${echapper(o)}</option>`).join('');

  const combo = (attrs, classe, aide) => `<div class="motif-boite">
      <input ${attrs} class="${classe}" placeholder="${echapper(aide)}" autocomplete="off">
      <div class="motif-liste enfonce" hidden></div>
    </div>`;

  const champHTML = (c, attrs = `data-champ="${c.champ}"`) => {
    let entree;
    switch (c.type) {
      case 'zone':
        entree = `<textarea ${attrs} rows="3"></textarea>`;
        break;
      case 'liste':
        entree = `<select ${attrs}>${optionsListe(c.liste)}</select>`;
        break;
      case 'motif':
        entree = combo(attrs, 'motif-saisie', 'Code ou mots-clés : ACR, douleur poitrine, chute…');
        break;
      case 'commune':
        entree = combo(attrs, 'commune-saisie', 'Commune de l\'Hérault');
        break;
      case 'adresse':
        entree = combo(attrs, 'adresse-saisie', 'N° et rue, commune (propositions de l\'IGN)');
        break;
      case 'priorite':
        entree = `<div class="priorites">${catalog.PRIORITES.map((p) => `
            <label class="priorite priorite-${p.id}" title="${echapper(p.label)}">
              <input type="radio" name="${prefixe}-priorite" value="${p.id}" ${attrs}>
              <span>${p.id}</span>
            </label>`).join('')}
            <span class="libelle-priorite"></span>
          </div>`;
        break;
      default:
        entree = `<input ${attrs} ${c.aide ? `placeholder="${echapper(c.aide)}"` : ''}>`;
    }
    // Priorités : un <div>, pas un <label> qui engloberait les boutons
    // (un clic à côté cocherait le premier, P0).
    const balise = c.type === 'priorite' ? 'div' : 'label';
    return `<${balise} class="champ ${c.large ? 'large' : ''} champ-${c.type}">
      <span class="etiquette">${echapper(c.label)}</span>${entree}</${balise}>`;
  };

  conteneur.classList.add('formulaire');
  conteneur.innerHTML = `
    <div class="onglets onglets-dossier">
      ${catalog.ONGLETS_DOSSIER.map((o) => `
        <button type="button" class="onglet" data-onglet="${o.id}">${echapper(o.label)}</button>`).join('')}
    </div>
    <div class="contenu-formulaire enfonce-leger">
      ${catalog.ONGLETS_DOSSIER.map((o) => `
        <div class="page-onglet" data-page="${o.id}">
          ${o.id === 'recap' ? '<div class="synthese"></div>' : ''}
          ${o.id === 'patient' ? '<div class="barre-patient" data-victime="V1"></div>' : ''}
          <div class="grille-champs">${o.champs.map((c) => champHTML(c)).join('')}</div>
        </div>`).join('')}
    </div>`;

  const champs = () => conteneur.querySelectorAll('[data-champ]');

  function afficherOnglet(id) {
    ongletActif = id;
    conteneur.querySelectorAll('.onglet').forEach((b) => b.classList.toggle('actif', b.dataset.onglet === id));
    conteneur.querySelectorAll('.page-onglet').forEach((p) => { p.hidden = p.dataset.page !== id; });
  }
  afficherOnglet(ongletActif);
  conteneur.querySelector('.onglets-dossier').addEventListener('click', (e) => {
    const b = e.target.closest('[data-onglet]');
    if (b) afficherOnglet(b.dataset.onglet);
  });

  // Un même champ peut apparaître dans deux onglets : on garde les copies alignées.
  function propager(source) {
    conteneur.querySelectorAll(`[data-champ="${source.dataset.champ}"]`).forEach((el) => {
      if (el === source) return;
      if (el.type === 'radio') el.checked = el.value === source.value && source.checked;
      else el.value = source.value;
    });
    majLibellePriorite();
  }
  function ecrire(champ, valeur) {
    conteneur.querySelectorAll(`[data-champ="${champ}"]`).forEach((el) => { el.value = valeur; });
  }

  conteneur.addEventListener('input', (e) => {
    const el = e.target;
    if (!el.dataset.champ || el.classList.contains('motif-saisie')) return;
    propager(el);
    const immediat = el.type === 'radio' || el.tagName === 'SELECT';
    onSaisie(el.dataset.champ, el.value, immediat);
  });

  // ---- Motif : recherche par code, libellé ou mots-clés ----
  conteneur.querySelectorAll('.motif-saisie').forEach((saisie) => {
    const marquer = () => saisie.classList.toggle('hors-liste', !!saisie.value && !catalog.MOTIFS.includes(saisie.value));
    brancherCombo(saisie, saisie.nextElementSibling, {
      chercher: (t) => filtrerMotifs(catalog.MOTIFS, t, catalog.SYNONYMES_MOTIFS).slice(0, 60).map((m) => ({ label: m, valeur: m })),
      onChoix: (p) => {
        saisie.value = p.valeur;
        marquer();
        propager(saisie);
        onSaisie(saisie.dataset.champ, p.valeur, true);
      },
    });
    saisie.addEventListener('input', marquer);
    saisie.addEventListener('blur', () => {
      // Texte libre accepté, mais signalé s'il n'est pas dans la liste.
      propager(saisie);
      onSaisie(saisie.dataset.champ, saisie.value, true);
    });
  });

  // ---- Commune : liste des communes de l'Hérault (hors ligne) ----
  conteneur.querySelectorAll('.commune-saisie').forEach((saisie) => {
    brancherCombo(saisie, saisie.nextElementSibling, {
      surFocus: false,
      chercher: (t) => {
        const n = normaliser(t).replace(/[^a-z0-9]+/g, ' ').trim();
        if (!n) return [];
        const debut = [];
        const dedans = [];
        for (const c of communes) {
          const nom = normaliser(c.nom).replace(/[^a-z0-9]+/g, ' ');
          if (nom.startsWith(n) || c.cp.startsWith(n)) debut.push(c);
          else if (nom.includes(n)) dedans.push(c);
        }
        return [...debut, ...dedans].slice(0, 30).map((c) => ({ label: c.nom, detail: c.cp, commune: c }));
      },
      onChoix: async ({ commune: c }) => {
        ecrire('circonstances.commune', c.nom);
        onLocaliser({ commune: c.nom, lat: c.lat, lon: c.lon, precision: 'commune' });
        // Adresse déjà saisie : on la cherche dans la commune choisie.
        const champAdresse = conteneur.querySelector('[data-champ="circonstances.adresse"]');
        const adresse = champAdresse && champAdresse.value.trim();
        if (!adresse || !chercherAdresses) return;
        const r = await chercherAdresses(adresse, { commune: c.nom });
        const a = r.find((x) => x.type !== 'municipality');
        if (a && normaliser(a.commune) === normaliser(c.nom)) {
          onLocaliser({ adresse: a.adresse, commune: a.commune, lat: a.lat, lon: a.lon, precision: 'adresse' });
          ecrire('circonstances.adresse', a.adresse);
        }
      },
    });
  });

  // ---- Adresse : géocodage IGN (en ligne) ----
  conteneur.querySelectorAll('.adresse-saisie').forEach((saisie) => {
    if (!chercherAdresses) return;
    brancherCombo(saisie, saisie.nextElementSibling, {
      surFocus: false,
      delai: 300,
      chercher: async (t) => {
        // Commune déjà connue : on cherche d'abord dans celle-ci, puis dans
        // tout le département (la même rue existe dans plusieurs communes).
        const champ = conteneur.querySelector('[data-champ="circonstances.commune"]');
        const commune = champ && communes.find((c) => normaliser(c.nom) === normaliser(champ.value));
        let r = commune ? await chercherAdresses(t, { commune: commune.nom }) : [];
        if (!r.length) r = await chercherAdresses(t);
        return r.map((a) => ({ label: a.label, adresse: a }));
      },
      onChoix: ({ adresse: a }) => {
        ecrire('circonstances.adresse', a.adresse);
        ecrire('circonstances.commune', a.commune);
        onLocaliser({
          adresse: a.adresse, commune: a.commune, lat: a.lat, lon: a.lon,
          precision: a.type === 'municipality' ? 'commune' : 'adresse',
        });
      },
    });
  });

  function majLibellePriorite() {
    const coche = conteneur.querySelector('.priorites input:checked');
    const p = coche && catalog.PRIORITES.find((x) => x.id === coche.value);
    conteneur.querySelectorAll('.libelle-priorite').forEach((el) => {
      el.textContent = p ? p.label : 'NON DÉFINIE';
      // P0 : rappel du départ réflexe que l'ARM décide seul.
      el.title = p && p.id === 'P0'
        ? `Départ réflexe : engagez le SMUR sans attendre le médecin, puis informez-le.\n- ${((window.DEPARTS_REFLEXES || {}).INDICATIONS || []).join('\n- ')}`
        : '';
      el.classList.toggle('reflexe', !!(p && p.id === 'P0'));
    });
  }

  return {
    /**
     * Remplit le formulaire avec le dossier. Sans `force`, le champ en
     * cours de saisie n'est pas écrasé.
     */
    remplir(dossier, { force = false } = {}) {
      champs().forEach((el) => {
        const [section, nom] = el.dataset.champ.split('.');
        let valeur = dossier ? (dossier[section] && dossier[section][nom]) ?? '' : '';
        // Résumé de l'ARM : abrégé (DLR THO, ATCD…) si le poste le demande.
        if (el.dataset.champ === 'regulation.resume' && valeur) valeur = abregerSiDemande(valeur);
        if (el.type === 'radio') {
          el.checked = el.value === valeur;
        } else if (force || (document.activeElement !== el && el.value !== valeur)) {
          el.value = valeur;
          if (el.classList.contains('motif-saisie')) {
            el.classList.toggle('hors-liste', !!valeur && !catalog.MOTIFS.includes(valeur));
          }
        }
      });
      majLibellePriorite();
    },
    /** Active ou grise tout le formulaire. */
    activer(oui) {
      actif = oui;
      conteneur.classList.toggle('inactif', !oui);
      champs().forEach((el) => { el.disabled = !oui; });
      conteneur.querySelectorAll('[data-champ-patient]').forEach((el) => { el.disabled = !oui; });
    },
    /** Valeurs actuelles de tous les champs. */
    valeurs() {
      const v = {};
      champs().forEach((el) => {
        if (el.type === 'radio') { if (el.checked) v[el.dataset.champ] = el.value; } else v[el.dataset.champ] = el.value;
      });
      if (!Object.keys(v).some((k) => k.endsWith('.priorite'))) {
        const radio = conteneur.querySelector('.priorites input');
        if (radio) v[radio.dataset.champ] = '';
      }
      return v;
    },
    /** Bloc de synthèse en tête du récapitulatif (HTML). */
    synthese(html) {
      const el = conteneur.querySelector('.synthese');
      if (el && el._html !== html) { el.innerHTML = html; el._html = html; }
    },
    afficherOnglet,
    /**
     * Afflux de victimes (plan NOVI) : l'onglet « Triage » remplace les
     * onglets Patient. Il contient le tableau de tri et d'évacuation.
     * @param {string|null} html tableau NOVI, null s'il n'y a pas d'afflux
     * @param {boolean} aTraiter des victimes attendent d'être prises en charge
     */
    majTriage(html, aTraiter = false) {
      let onglet = conteneur.querySelector('.onglets-dossier [data-onglet="triage"]');
      let page = conteneur.querySelector('.page-onglet[data-page="triage"]');
      const patients = conteneur.querySelectorAll('.onglets-dossier [data-onglet^="patient"]');
      if (!html) {
        if (onglet) { onglet.remove(); page.remove(); }
        patients.forEach((b) => { b.hidden = false; });
        if (ongletActif === 'triage') afficherOnglet('recap');
        return;
      }
      if (!onglet) {
        onglet = document.createElement('button');
        onglet.type = 'button';
        onglet.className = 'onglet onglet-triage';
        onglet.dataset.onglet = 'triage';
        onglet.textContent = 'Triage';
        onglet.title = 'Plan NOVI : trier les victimes (UA, UR, impliqués, DCD) et les évacuer';
        const ref = conteneur.querySelector('.onglets-dossier [data-onglet="patient"]');
        conteneur.querySelector('.onglets-dossier').insertBefore(onglet, ref);
        page = document.createElement('div');
        page.className = 'page-onglet page-triage';
        page.dataset.page = 'triage';
        conteneur.querySelector('.contenu-formulaire').appendChild(page);
        page.addEventListener('pointerdown', (e) => {
          const b = e.target.closest('button:not(:disabled)');
          if (b) gererClicBilan(b);
        });
        afficherOnglet('triage');
      }
      patients.forEach((b) => { b.hidden = true; });
      if (ongletActif.startsWith('patient')) afficherOnglet('triage');
      onglet.classList.toggle('a-traiter', aTraiter);
      majHTMLOrientation(page, html);
    },
    /**
     * Plusieurs patients : un onglet « Patient N » par victime, à côté de
     * Récapitulatif, Lieu, Appelant. Le patient 1 garde l'onglet Patient.
     * @param {Array<{id: string, label?: string}>} victimes
     */
    majPatients(victimes) {
      const n = victimes.length;
      const ongletP = conteneur.querySelector('.onglets-dossier [data-onglet="patient"]');
      const pageP = conteneur.querySelector('.page-onglet[data-page="patient"]');
      if (!ongletP || !pageP) return;
      ongletP.textContent = n > 1 ? 'Patient 1' : 'Patient';
      ongletP.title = n > 1 && victimes[0].label ? victimes[0].label : '';
      const champsPatient = (catalog.ONGLETS_DOSSIER.find((o) => o.id === 'patient') || { champs: [] }).champs;
      let precedentOnglet = ongletP;
      let precedentePage = pageP;
      const voulus = new Set(victimes.slice(1).map((x) => x.id));
      conteneur.querySelectorAll('[data-onglet^="patient-"], [data-page^="patient-"]').forEach((el) => {
        const vid = (el.dataset.onglet || el.dataset.page).slice(8);
        if (!voulus.has(vid)) el.remove();
      });
      if (ongletActif.startsWith('patient-') && !voulus.has(ongletActif.slice(8))) afficherOnglet('patient');
      for (const x of victimes.slice(1)) {
        let onglet = conteneur.querySelector(`[data-onglet="patient-${x.id}"]`);
        let page = conteneur.querySelector(`[data-page="patient-${x.id}"]`);
        if (!onglet) {
          onglet = document.createElement('button');
          onglet.type = 'button';
          onglet.className = 'onglet onglet-victime';
          onglet.dataset.onglet = `patient-${x.id}`;
          onglet.textContent = `Patient ${x.id.slice(1)}`;
          page = document.createElement('div');
          page.className = 'page-onglet';
          page.dataset.page = `patient-${x.id}`;
          page.hidden = true;
          page.innerHTML = `<div class="barre-patient" data-victime="${x.id}"></div>
            <div class="grille-champs">${champsPatient.map((c) => champHTML(c,
    `data-champ-patient="${c.champ.split('.')[1]}" data-victime="${x.id}"`)).join('')}</div>`;
          page.querySelectorAll('[data-champ-patient]').forEach((el) => {
            el.disabled = !actif;
            if (el.dataset.champPatient === 'ageUnite') el.value = 'ans';
          });
        }
        onglet.title = x.label || '';
        precedentOnglet.after(onglet);
        precedentePage.after(page);
        precedentOnglet = onglet;
        precedentePage = page;
      }
    },
    /** Identité des patients 2, 3… (dossier.patients). */
    remplirPatients(dossier) {
      conteneur.querySelectorAll('[data-champ-patient]').forEach((el) => {
        const p = (dossier && dossier.patients && dossier.patients[el.dataset.victime]) || {};
        const valeur = p[el.dataset.champPatient] ?? (el.dataset.champPatient === 'ageUnite' ? 'ans' : '');
        if (document.activeElement !== el && el.value !== valeur) el.value = valeur;
      });
    },
    estActif: () => actif,
    ongletActif: () => ongletActif,
  };
}

/** Bloc récapitulatif d'un dossier (lecture seule). */
function syntheseDossier(dossier, etat, { formatHeure, LIBELLES_STATUT_DOSSIER }) {
  if (!dossier) return '';
  const c = dossier.circonstances;
  const p = dossier.patient;
  const a = dossier.appelant;
  const adresse = [c.adresse, c.commune].filter(Boolean).join(', ') || '—';
  const patient = [p.nom, p.prenom].filter(Boolean).join(' ') || '—';
  const age = p.age ? `${p.age} ${p.ageUnite || ''}` : '?';
  const moyens = dossier.moyens.filter((m) => !m.libereA).map((m) => m.nom).join(', ') || 'Aucun';
  const loc = dossier.localisation;
  const localisation = !loc ? 'NON LOCALISÉ — choisissez une adresse ou une commune proposée'
    : loc.precision === 'adresse' ? 'Adresse précise' : 'Centre de la commune';
  const ligne = (k, v) => `<tr><th>${k}</th><td>${echapper(v)}</td></tr>`;
  return `<table class="synthese-table">
    ${ligne('Dossier', `${dossier.numero} — ${LIBELLES_STATUT_DOSSIER[dossier.statut]}`)}
    ${ligne('Ouvert le', `${formatHeure(dossier.creeA, true)}`)}
    ${ligne('Adresse', adresse)}
    <tr><th>Localisation</th><td class="${loc ? '' : 'alerte'}">${echapper(localisation)}</td></tr>
    ${ligne('Patient', `${patient} — ${p.sexe || 'sexe ?'} — ${age}`)}
    ${ligne('Appelant', `${[a.nom, a.prenom].filter(Boolean).join(' ') || '—'} (${a.rappel || a.telephone})`)}
    ${ligne('Moyens', moyens)}
    ${ligne('Appel pris par', dossier.priseParARM ? `${dossier.priseParARM} (ARM)` : '—')}
    ${ligne('Régulé par', dossier.regulePar ? `${dossier.regulePar} (MR)` : dossier.statut === 'attente_rm' ? 'en attente du médecin régulateur' : '—')}
  </table>`;
}
