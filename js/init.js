/* Chargé dans <head> : applique thème et langue avant l'affichage (pas de flash). */
(function () {
    var d = document.documentElement, theme = null, lang = null;
    try { theme = localStorage.getItem('theme'); lang = localStorage.getItem('lang'); } catch (e) {}
    if (!theme) theme = window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    if (!lang) lang = 'fr'; /* français par défaut (aussi pour les moteurs de recherche), anglais sur choix */
    d.setAttribute('data-bs-theme', theme);
    d.lang = lang;
})();
