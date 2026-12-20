/**
 * L'écran du téléphone : ce que toutes les pages du joueur partagent pour
 * tenir sur un téléphone, quelle que soit sa taille et son sens.
 *
 * Chargé par chaque page joueur (pas /admin ni /diagnostic), en `defer`.
 * Deux blocs, nés de l'audit du 19 décembre 2026 (33 pages, sept tailles,
 * téléphones et tablettes, debout et couchés) :
 *
 *   1. « Tourne ton téléphone » quand un téléphone est tenu couché ;
 *   2. les libellés courts (tuiles, onglets) qui se serrent au lieu de se
 *      couper en « … ».
 */

/* ------------------------------------------------- tourne ton téléphone

   Le jeu se joue debout : l'accueil, le vestiaire, la fiche d'un Fanzzy, le
   duel et le Virage sont des écrans d'au moins 560 px de haut (`--ecran-min`,
   ui.css). Couché, un téléphone en offre 350 à 430 : l'audit a vu le
   vestiaire écrasé (tuiles sur l'avatar), l'accueil sans le nom de ses
   tuiles, la fiche et les arènes à faire défiler. L'appli Android est déjà
   tenue debout (`android/twa-manifest.json`), l'icône installée aussi
   (`manifest.webmanifest`) ; dans un navigateur, on ne peut pas tenir
   l'écran : on le dit (choix de Gaël du 20 décembre 2026, « Petits
   correctifs + portrait »).

   La règle d'apparition est dans ui.css (« Tourne ton téléphone ») : une
   requête média, et non un calcul ici, pour que le voile tombe au moment
   même où l'écran tourne, sans attendre un script. Ce bloc ne fait que poser
   l'élément, une fois, avec son texte en français — `langue.js` le traduit
   comme le reste de la page. */
(() => {
  const poser = () => {
    if (document.querySelector('.tbf-tourne')) return;
    const voile = document.createElement('div');
    voile.className = 'tbf-tourne';
    voile.setAttribute('role', 'alert');
    voile.innerHTML = `
      <div class="tbf-tourne-tel" aria-hidden="true"></div>
      <p class="tbf-tourne-titre">Tourne ton téléphone</p>
      <p class="tbf-tourne-sous">Le jeu se joue debout, comme en tribune.</p>`;
    document.body.append(voile);
  };
  if (document.body) poser();
  else document.addEventListener('DOMContentLoaded', poser, { once: true });
})();

/* ---------------------------------------------- les libellés qui se serrent

   Audit du 19 décembre 2026 (téléphones de 360 à 412 px, tablettes) : des mots
   coupés en « … » là où il manquait trois à dix pixels — « CLASSE… » sur la
   tuile de l'accueil, « ÉQUIPEM… » au vestiaire, « PREMIERS … » et « QUESTI… »
   dans Missions, « DÉPLACEM… » dans les mini-jeux. Une destination tronquée se
   devine au lieu de se lire.

   Ce bloc garde la règle de la feuille (une ligne, « … » en dernier recours)
   et la retarde : un libellé qui déborde perd d'abord l'espacement de ses
   capitales, puis sa lettre rapetisse par quarts de pixel, jusqu'à 80 % de sa
   taille et jamais sous 8,5 px. Au-delà, le « … » de la feuille reprend la
   main. Le style posé est en ligne et repart de zéro à chaque mesure : une
   tuile qui grandit (écran tourné, tablette) retrouve sa vraie taille.

   Suivi : chaque libellé est observé (`ResizeObserver`) pour être remesuré
   quand il paraît (un onglet dans un tiroir fermé mesure 0) ; les nouveaux
   sont trouvés par un `MutationObserver` sur la page. Le libellé lui-même
   change de largeur quand on le serre, mais il revient au même état à chaque
   passe : l'observateur ne se relance pas en boucle. */
(() => {
  const LIBELLES = '.tbf-case .lib, .tbf-onglet';
  const deborde = (el) => el.scrollWidth > el.clientWidth + 0.5;
  const ajuster = (el) => {
    el.style.letterSpacing = '';
    el.style.fontSize = '';
    if (!el.isConnected || !el.clientWidth || !deborde(el)) return;
    const base = parseFloat(getComputedStyle(el).fontSize);
    el.style.letterSpacing = '0';
    const plancher = Math.max(8.5, base * 0.8);
    let taille = base;
    while (deborde(el) && taille - 0.25 >= plancher) {
      taille -= 0.25;
      el.style.fontSize = `${taille}px`;
    }
  };
  if (!window.ResizeObserver) return;
  const vus = new WeakSet();
  const ro = new ResizeObserver((entrees) => { for (const e of entrees) ajuster(e.target); });
  const chercher = () => {
    for (const el of document.querySelectorAll(LIBELLES)) {
      if (vus.has(el)) continue;
      vus.add(el);
      ro.observe(el);
    }
  };
  let image = 0;
  const bientot = () => { cancelAnimationFrame(image); image = requestAnimationFrame(chercher); };
  const demarrer = () => {
    chercher();
    new MutationObserver(bientot).observe(document.body, { childList: true, subtree: true });
    // Oswald arrive après le repli, plus étroite : on remesure tout.
    document.fonts?.ready?.then(() => {
      for (const el of document.querySelectorAll(LIBELLES)) ajuster(el);
    });
  };
  if (document.body) demarrer();
  else document.addEventListener('DOMContentLoaded', demarrer, { once: true });
})();
