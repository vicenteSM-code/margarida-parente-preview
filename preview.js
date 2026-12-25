// Look-only copy of the shop. Every page sits in index.html as a <template>;
// the #name in the address picks which one shows. English names start with "en-".
{
  const say = {
    pt: 'Isto é uma pré-visualização. Esta função só vai funcionar na loja final.',
    en: 'This is a preview. This feature will only work in the final shop.',
  };
  const $ = (id) => document.getElementById(id);
  let timer;
  const note = () => {
    $('PreviewNote').textContent = say[document.documentElement.lang === 'en' ? 'en' : 'pt'];
    $('PreviewNote').hidden = false;
    clearTimeout(timer);
    timer = setTimeout(() => { $('PreviewNote').hidden = true; }, 5000);
  };

  let first = true;
  const show = () => {
    const name = decodeURIComponent(location.hash.slice(1));
    const page = $('page-' + name) || $('page-inicio');
    const lang = page.dataset.lang;
    document.documentElement.lang = lang === 'en' ? 'en' : 'pt-PT';
    $('top').replaceChildren($('top-' + lang).content.cloneNode(true));
    $('main').replaceChildren(page.content.cloneNode(true));
    $('bottom').replaceChildren($('bottom-' + lang).content.cloneNode(true));
    // As in the shop, the newsletter never opens by itself on these pages.
    if (page.dataset.quiet) $('Newsletter').removeAttribute('data-delay');
    $('PreviewNote').hidden = true;
    startPage();
    if (!first) { window.scrollTo(0, 0); $('main').focus({ preventScroll: true }); }
    first = false;
  };

  document.addEventListener('click', (event) => {
    const link = event.target.closest('a');
    const button = event.target.closest('button');
    if (link?.getAttribute('href') === '#') { event.preventDefault(); note(); }
    if (link?.classList.contains('skip')) { event.preventDefault(); $('main').focus(); }
    if (button?.name === 'locale_code') {
      event.preventDefault();
      const now = location.hash.slice(1) || 'inicio';
      const plain = now.replace(/^en-/, '');
      location.hash = button.value === 'en' ? 'en-' + plain : plain;
    }
    if (button?.closest('form[method=dialog]')) { event.preventDefault(); button.closest('dialog').close(); }
  });
  document.addEventListener('submit', (event) => {
    event.preventDefault();
    event.target.closest('dialog')?.close();
    note();
  });
  window.addEventListener('hashchange', show);
  show();
}
