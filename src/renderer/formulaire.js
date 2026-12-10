// Formulaire du dossier de régulation, partagé par la fenêtre de prise
// d'appel et la fenêtre « dossier ». Construit à partir de la description
// envoyée par le moteur (catalog.ONGLETS_DOSSIER).
/* global document, echapper */

/** Met en minuscules et retire les accents, pour la recherche. */
function normaliser(texte) {
  return String(texte).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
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
 * @param {HTMLElement} conteneur
 * @param {object} catalog  catalogue reçu du moteur
 * @param {object} opts
 * @param {(champ: string, valeur: string, immediat: boolean) => void} opts.onSaisie
 * @param {() => object} [opts.synthese] données pour le bloc de synthèse
 */
function creerFormulaire(conteneur, catalog, { onSaisie }) {
  let ongletActif = catalog.ONGLETS_DOSSIER[0].id;
  let actif = false;
  const prefixe = `f${Math.random().toString(36).slice(2, 7)}`;

  const optionsListe = (nom) => '<option value=""></option>'
    + (catalog[nom] || []).map((o) => `<option>${echapper(o)}</option>`).join('');

  const champHTML = (c) => {
    const attrs = `data-champ="${c.champ}"`;
    let entree;
    switch (c.type) {
      case 'zone':
        entree = `<textarea ${attrs} rows="3"></textarea>`;
        break;
      case 'liste':
        entree = `<select ${attrs}>${optionsListe(c.liste)}</select>`;
        break;
      case 'motif':
        entree = `<div class="motif-boite">
            <input ${attrs} class="motif-saisie" placeholder="Tapez des mots-clés : douleur, poitrine, chute…" autocomplete="off">
            <div class="motif-liste enfonce" hidden></div>
          </div>`;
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
    return `<label class="champ ${c.large ? 'large' : ''} champ-${c.type}">
      <span class="etiquette">${echapper(c.label)}</span>${entree}</label>`;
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
          <div class="grille-champs">${o.champs.map(champHTML).join('')}</div>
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

  conteneur.addEventListener('input', (e) => {
    const el = e.target;
    if (!el.dataset.champ || el.classList.contains('motif-saisie')) return;
    propager(el);
    const immediat = el.type === 'radio' || el.tagName === 'SELECT';
    onSaisie(el.dataset.champ, el.value, immediat);
  });

  // ---- Saisie du motif avec recherche ----
  const saisieMotif = conteneur.querySelector('.motif-saisie');
  const listeMotif = conteneur.querySelector('.motif-liste');
  let suggestions = [];
  let indexSuggestion = 0;

  function ouvrirListe() {
    suggestions = filtrerMotifs(catalog.MOTIFS, saisieMotif.value, catalog.SYNONYMES_MOTIFS).slice(0, 40);
    indexSuggestion = 0;
    listeMotif.innerHTML = suggestions.length
      ? suggestions.map((m, i) => `<div class="motif-option ${i === 0 ? 'survol' : ''}" data-i="${i}">${echapper(m)}</div>`).join('')
      : '<div class="motif-aucun">Aucun motif ne correspond</div>';
    listeMotif.hidden = false;
  }
  function fermerListe() { listeMotif.hidden = true; }
  function choisirMotif(motif) {
    saisieMotif.value = motif;
    saisieMotif.classList.remove('hors-liste');
    fermerListe();
    propager(saisieMotif);
    onSaisie(saisieMotif.dataset.champ, motif, true);
  }
  function surligner(i) {
    indexSuggestion = Math.max(0, Math.min(suggestions.length - 1, i));
    listeMotif.querySelectorAll('.motif-option').forEach((o, j) => o.classList.toggle('survol', j === indexSuggestion));
    const el = listeMotif.querySelector('.survol');
    if (el) el.scrollIntoView({ block: 'nearest' });
  }

  saisieMotif.addEventListener('input', () => {
    saisieMotif.classList.toggle('hors-liste', !!saisieMotif.value && !catalog.MOTIFS.includes(saisieMotif.value));
    ouvrirListe();
  });
  saisieMotif.addEventListener('focus', ouvrirListe);
  saisieMotif.addEventListener('keydown', (e) => {
    if (listeMotif.hidden && e.key === 'ArrowDown') { ouvrirListe(); return; }
    if (e.key === 'ArrowDown') { surligner(indexSuggestion + 1); e.preventDefault(); }
    if (e.key === 'ArrowUp') { surligner(indexSuggestion - 1); e.preventDefault(); }
    if (e.key === 'Enter') {
      e.preventDefault();
      if (suggestions[indexSuggestion]) choisirMotif(suggestions[indexSuggestion]);
    }
    if (e.key === 'Escape') fermerListe();
  });
  // "mousedown" : on choisit avant que la saisie ne perde le focus.
  listeMotif.addEventListener('mousedown', (e) => {
    const o = e.target.closest('.motif-option');
    if (o) { e.preventDefault(); choisirMotif(suggestions[Number(o.dataset.i)]); }
  });
  saisieMotif.addEventListener('blur', () => {
    fermerListe();
    // Texte libre accepté, mais signalé s'il n'est pas dans la liste.
    onSaisie(saisieMotif.dataset.champ, saisieMotif.value, true);
  });

  function majLibellePriorite() {
    const coche = conteneur.querySelector('.priorites input:checked');
    const p = coche && catalog.PRIORITES.find((x) => x.id === coche.value);
    conteneur.querySelectorAll('.libelle-priorite').forEach((el) => {
      el.textContent = p ? p.label : 'NON DÉFINIE';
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
        const valeur = dossier ? (dossier[section] && dossier[section][nom]) ?? '' : '';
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
  const ligne = (k, v) => `<tr><th>${k}</th><td>${echapper(v)}</td></tr>`;
  return `<table class="synthese-table">
    ${ligne('Dossier', `${dossier.numero} — ${LIBELLES_STATUT_DOSSIER[dossier.statut]}`)}
    ${ligne('Ouvert le', `${formatHeure(dossier.creeA, true)}`)}
    ${ligne('Adresse', adresse)}
    ${ligne('Patient', `${patient} — ${p.sexe || 'sexe ?'} — ${age}`)}
    ${ligne('Appelant', `${[a.nom, a.prenom].filter(Boolean).join(' ') || '—'} (${a.rappel || a.telephone})`)}
    ${ligne('Moyens', moyens)}
  </table>`;
}
