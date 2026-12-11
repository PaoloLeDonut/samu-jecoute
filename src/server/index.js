#!/usr/bin/env node
// Serveur de jeu autonome (sans fenêtre), pour héberger une partie sur une
// machine qui ne joue pas : un PC allumé en permanence, un serveur loué…
//
//   npm run serveur                      (port 8015)
//   npm run serveur -- --port 9000 --mot-de-passe secret

const { GameEngine } = require('../shared/engine');
const { creerServiceIGN } = require('../shared/itineraire');
const { demarrerServeur, adressesLocales, PORT_PAR_DEFAUT } = require('./serveur');

function option(nom, defaut) {
  const i = process.argv.indexOf(`--${nom}`);
  return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : defaut;
}

async function main() {
  const engine = new GameEngine({ itineraire: creerServiceIGN() });
  const port = Number(option('port', PORT_PAR_DEFAUT));
  const motDePasse = option('mot-de-passe', '');
  const heure = () => new Date().toLocaleTimeString('fr-FR');
  const serveur = await demarrerServeur(engine, {
    port, motDePasse, journal: (t) => console.log(`[${heure()}] ${t}`),
  });
  engine.start();
  console.log(`Serveur SAMU Centre 15 démarré sur le port ${serveur.port}${motDePasse ? ' (mot de passe exigé)' : ''}.`);
  for (const ip of adressesLocales()) console.log(`  Les joueurs se connectent à : ${ip}:${serveur.port}`);
  process.on('SIGINT', async () => {
    console.log('Arrêt du serveur…');
    engine.stop();
    await serveur.fermer();
    process.exit(0);
  });
}

main().catch((e) => {
  console.error(e.code === 'EADDRINUSE' ? 'Ce port est déjà utilisé.' : e);
  process.exit(1);
});
