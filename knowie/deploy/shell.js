/**
 * Knowie AI — shell della web app.
 * Esporta l'HTML della pagina che carica CSS, JS e icone dalla CDN.
 * Usato dal deploy serverless (Supabase Edge Function) e come sorgente unica.
 */

const CDN = 'https://cdn.jsdelivr.net/gh/alexlatifi2012-star/freellmapi@fe67bfb/knowie';

const HTML = [
  '<!doctype html>',
  '<html lang="it">',
  '<head>',
  '<meta charset="utf-8">',
  '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">',
  '<title>Knowie AI</title>',
  '<meta name="description" content="Il tuo tutor personale per studiare: spiegazioni, quiz, schede, lavagna.">',
  '<meta name="color-scheme" content="dark light">',
  '<meta name="theme-color" content="#0f0e13">',
  '<meta name="apple-mobile-web-app-capable" content="yes">',
  '<meta name="mobile-web-app-capable" content="yes">',
  '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">',
  '<meta name="apple-mobile-web-app-title" content="Knowie">',
  '<meta name="format-detection" content="telephone=no">',
  '<link rel="apple-touch-icon" href="' + CDN + '/icons/icon-180.png">',
  '<link rel="icon" href="' + CDN + '/icons/mascot.svg" type="image/svg+xml">',
  '<link rel="stylesheet" href="' + CDN + '/app.css">',
  '</head>',
  '<body>',
  '<div class="app" id="app">',
  '<aside class="sidebar" id="sidebar" aria-label="Navigazione"></aside>',
  '<main class="main" id="main"></main>',
  '<nav class="tabbar" id="tabbar" aria-label="Navigazione principale"></nav>',
  '</div>',
  '<div class="sheet-wrap" id="sheetWrap" hidden>',
  '<div class="sheet-backdrop" data-action="close-sheet"></div>',
  '<div class="sheet" id="sheet" role="dialog" aria-modal="true"></div>',
  '</div>',
  '<div class="toast" id="toast" role="status" aria-live="polite" hidden></div>',
  '<input type="file" id="fileInput" accept="image/*,application/pdf,.txt,.md" hidden>',
  '<input type="file" id="cameraInput" accept="image/*" capture="environment" hidden>',
  '<script type="module" src="' + CDN + '/js/app.js"><' + '/script>',
  '</body>',
  '</html>'
].join('\n');

export default HTML;
export { CDN };
