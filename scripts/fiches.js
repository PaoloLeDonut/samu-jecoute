#!/usr/bin/env node
// Fiches des scénarios : pour chaque scénario et chaque variante, la réponse
// de l'appelant à chaque question et à chaque consigne (état initial).
// Usage : node scripts/fiches.js [dossier de sortie]  (défaut : fiches/)
const fs = require('fs');
const path = require('path');
const sc = require('../src/shared/scenarios');
const { QUESTIONS, CONSIGNES } = require('../src/shared/catalog');

const sortie = path.resolve(process.argv[2] || 'fiches');
fs.mkdirSync(sortie, { recursive: true });
const ligne = (a, b) => `| ${a} | ${String(b).replace(/\|/g, '/').replace(/\n/g, ' ')} |`;
let total = 0;
for (const s of sc.SCENARIOS) {
  const md = [`# ${s.titre} (${s.id})`, ''];
  for (const v of s.variantes) {
    const etat = v.clinique ? v.clinique.initial : null;
    md.push(`## ${v.titre} — ${v.id} (${v.attendu.motif.split(' ')[0]}, ${v.attendu.priorite})`, '');
    md.push(`> ${sc.pitch(s.id, v.id)}`, '');
    md.push('| Question | Réponse |', '|---|---|');
    for (const q of QUESTIONS) {
      md.push(ligne(q.label, sc.reponse(s.id, v.id, q.id, etat)));
      total += 1;
    }
    for (const p of sc.precisions(s.id, v.id)) md.push(ligne(`★ ${p.label}`, p.reponse));
    md.push('', '| Consigne | Réponse |', '|---|---|');
    for (const c of CONSIGNES) {
      md.push(ligne(c.label, sc.reponseConsigne(s.id, v.id, etat, c.id)));
      total += 1;
    }
    md.push('');
  }
  fs.writeFileSync(path.join(sortie, `${s.id}.md`), md.join('\n'));
}
console.log(`${sc.SCENARIOS.length} scénarios, ${total} réponses écrites dans ${sortie}`);
