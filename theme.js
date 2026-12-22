// Se carga antes de pintar la página para que no parpadee el tema equivocado.
(() => {
  let saved = null;
  try { saved = localStorage.getItem('tema'); } catch { /* sin permiso de almacenamiento */ }
  window.setTheme = (name) => {
    document.documentElement.dataset.theme = name;
    document.querySelector('meta[name=theme-color]').content = name === 'light' ? '#f1f3f2' : '#07242d';
    document.querySelector('meta[name=color-scheme]').content = name;
  };
  window.setTheme(saved === 'light' ? 'light' : 'dark');
})();
