// Fenêtre outil (menu Outils / Dossiers) : glossaire des abréviations ou
// recherche de dossiers, dans une vraie fenêtre au style du logiciel, qu'on
// déplace d'un écran à l'autre comme une fiche patient.
/* global window, document, abonner, echapper, formatHeure */

const api = window.samu;
const OUTIL = new URLSearchParams(window.location.search).get('outil');
const corps = document.querySelector('.corps-outil');

document.querySelector('.controles-fenetre').addEventListener('click', (e) => {
  const b = e.target.closest('[data-fenetre]');
  if (b) api.controleFenetre(b.dataset.fenetre);
});
document.querySelector('.barre-titre-xp').addEventListener('dblclick', (e) => {
  if (!e.target.closest('.controles-fenetre')) api.controleFenetre('agrandir');
});
api.onFenetre((etatFenetre) => {
  const b = document.querySelector('[data-fenetre="agrandir"]');
  b.textContent = etatFenetre === 'agrandie' ? '❐' : '□';
  b.title = etatFenetre === 'agrandie' ? 'Restaurer' : 'Agrandir';
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') api.controleFenetre('fermer'); });

const plat = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function titrer(t) {
  document.getElementById('titre-outil').textContent = t;
  document.title = `PARS 15 - ${t}`;
}

// ---- Glossaire des abréviations ----------------------------------------------

function glossaire() {
  titrer('Abréviations');
  const liste = ((window.RESUME_ARM && window.RESUME_ARM.GLOSSAIRE) || []).slice().sort((a, b) => a[0].localeCompare(b[0]));
  corps.innerHTML = `<div class="barre-outils barre-outil-recherche">
      <label>Rechercher : <input type="search" data-filtre autocomplete="off" placeholder="Abréviation ou mot…"></label>
      <span class="compte-outil" data-compte></span></div>
    <div class="table-defilante enfonce"><table class="table table-glossaire">
      <thead><tr><th>Abréviation</th><th>Signification</th></tr></thead>
      <tbody>${liste.map(([c, l]) => `<tr><td class="abreviation">${echapper(c)}</td><td>${echapper(l)}</td></tr>`).join('')}</tbody>
    </table></div>`;
  const filtre = corps.querySelector('[data-filtre]');
  const compter = () => {
    const visibles = corps.querySelectorAll('tbody tr:not([hidden])').length;
    corps.querySelector('[data-compte]').textContent = `${visibles} / ${liste.length}`;
  };
  filtre.addEventListener('input', () => {
    const q = plat(filtre.value.trim());
    corps.querySelectorAll('tbody tr').forEach((tr) => { tr.hidden = !!q && !plat(tr.textContent).includes(q); });
    compter();
  });
  compter();
  filtre.focus();
  abonner(() => {});
}

// ---- Recherche de dossiers -------------------------------------------------------

const STATUTS = { actif: 'Actif', attente_rm: 'En attente RM', termine: 'Terminé' };
let ongletDossiers = 'tous';
let dernierEtat = null;

function dossiers() {
  titrer('Recherche de dossiers');
  corps.innerHTML = `<div class="onglets">
      <button type="button" class="onglet actif" data-onglet="tous">Tous <span></span></button>
      <button type="button" class="onglet" data-onglet="actif">Actifs <span></span></button>
      <button type="button" class="onglet" data-onglet="attente_rm">En attente RM <span></span></button>
      <button type="button" class="onglet" data-onglet="termine">Terminés <span></span></button>
      <label class="recherche-dossier" title="N° (les derniers chiffres suffisent), adresse, commune, motif, patient, moyen engagé">🔍
        <input type="search" data-filtre autocomplete="off" placeholder="N°, adresse, motif, patient, moyen…"></label>
    </div>
    <div class="table-defilante enfonce"><table class="table table-recherche-dossiers">
      <thead><tr><th>N°</th><th>Ouvert</th><th>Prio</th><th>Motif</th><th>Lieu</th><th>Patient</th><th>Moyens</th><th>Statut</th></tr></thead>
      <tbody></tbody></table></div>
    <div class="pied-outil">Double-clic sur un dossier pour l'ouvrir.</div>`;
  const filtre = corps.querySelector('[data-filtre]');
  filtre.addEventListener('input', () => remplirDossiers());
  corps.querySelector('.onglets').addEventListener('click', (e) => {
    const b = e.target.closest('[data-onglet]');
    if (!b) return;
    ongletDossiers = b.dataset.onglet;
    corps.querySelectorAll('[data-onglet]').forEach((x) => x.classList.toggle('actif', x === b));
    remplirDossiers();
  });
  const tbody = corps.querySelector('tbody');
  tbody.addEventListener('click', (e) => {
    const tr = e.target.closest('tr[data-dossier]');
    if (!tr) return;
    tbody.querySelectorAll('tr.selection').forEach((x) => x.classList.remove('selection'));
    tr.classList.add('selection');
  });
  tbody.addEventListener('dblclick', (e) => {
    const tr = e.target.closest('tr[data-dossier]');
    if (tr) api.ouvrirDossier(tr.dataset.dossier);
  });
  tbody.addEventListener('keydown', (e) => {
    const tr = e.target.closest('tr[data-dossier]');
    if (tr && e.key === 'Enter') api.ouvrirDossier(tr.dataset.dossier);
  });
  filtre.focus();
  abonner((etat) => { dernierEtat = etat; remplirDossiers(); });
}

function remplirDossiers() {
  const etat = dernierEtat;
  if (!etat) return;
  const mots = plat(corps.querySelector('[data-filtre]').value).split(/\s+/).filter(Boolean);
  const tous = [...etat.dossiers].sort((a, b) => (b.creeA || 0) - (a.creeA || 0));
  const correspond = (d) => {
    const t = plat([d.numero, d.circonstances.adresse, d.circonstances.commune, d.regulation.motif, d.patient.nom,
      d.patient.prenom, (d.moyens || []).map((m) => m.nom).join(' ')].join(' '));
    return mots.every((m) => t.includes(m));
  };
  const trouves = tous.filter(correspond);
  corps.querySelectorAll('[data-onglet]').forEach((b) => {
    const n = b.dataset.onglet === 'tous' ? trouves.length : trouves.filter((d) => d.statut === b.dataset.onglet).length;
    b.querySelector('span').textContent = `(${n})`;
  });
  const lignes = ongletDossiers === 'tous' ? trouves : trouves.filter((d) => d.statut === ongletDossiers);
  const tbody = corps.querySelector('tbody');
  const selection = (tbody.querySelector('tr.selection') || {}).dataset;
  const choisi = selection && selection.dossier;
  const html = lignes.map((d) => {
    const lieu = [d.circonstances.adresse, d.circonstances.commune].filter(Boolean).join(', ');
    const patient = [d.patient.nom, d.patient.prenom].filter(Boolean).join(' ');
    return `<tr data-dossier="${d.id}" tabindex="0" class="statut-${d.statut}${d.id === choisi ? ' selection' : ''}">
      <td>${echapper(d.numero)}</td><td>${formatHeure(d.creeA)}</td><td>${echapper(d.regulation.priorite || '—')}</td>
      <td>${echapper(d.regulation.motif || '—')}</td><td>${echapper(lieu || '—')}</td><td>${echapper(patient || '—')}</td>
      <td>${echapper((d.moyens || []).map((m) => m.nom).join(', ') || '—')}</td><td>${echapper(STATUTS[d.statut] || d.statut)}</td></tr>`;
  }).join('') || '<tr><td colspan="8" class="vide">Aucun dossier.</td></tr>';
  if (tbody._html !== html) { tbody.innerHTML = html; tbody._html = html; }
}

if (OUTIL === 'dossiers') dossiers(); else glossaire();
