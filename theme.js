// The theme's own script, wrapped so it can start again on each page.
function startPage() {
// Product photos: thumbnails swap the main photo, and a click enlarges it.
// Without JavaScript both are ordinary links to the full photo.
const main = document.querySelector('[data-zoom]');
const dialog = document.getElementById('Zoom');

if (main && dialog) {
  const photo = main.querySelector('img');

  for (const thumb of document.querySelectorAll('[data-thumb]')) {
    thumb.addEventListener('click', (event) => {
      event.preventDefault();
      document.querySelector('[data-thumb][aria-current]')?.removeAttribute('aria-current');
      thumb.setAttribute('aria-current', 'true');
      photo.removeAttribute('srcset');
      photo.removeAttribute('width');
      photo.removeAttribute('height');
      photo.src = thumb.dataset.src;
      photo.alt = thumb.dataset.alt;
      main.href = thumb.href;
    });
  }

  main.addEventListener('click', (event) => {
    event.preventDefault();
    const large = new Image();
    large.src = main.href;
    large.alt = photo.alt;
    dialog.querySelector('div').replaceChildren(large);
    dialog.showModal();
  });

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
}

// Paintings and testimonials: the buttons move one slide. Without JavaScript the list still swipes and scrolls.
function setUpCarousel(carousel) {
  const slides = carousel.querySelector('[data-slides]');
  const previous = carousel.querySelector('[data-previous]');
  const next = carousel.querySelector('[data-next]');

  const update = () => {
    const end = slides.scrollWidth - slides.clientWidth;
    previous.parentElement.hidden = end < 5;
    previous.disabled = slides.scrollLeft < 5;
    next.disabled = slides.scrollLeft > end - 5;
  };
  const move = (direction) => {
    const gap = parseFloat(getComputedStyle(slides).columnGap) || 0;
    slides.scrollBy({ left: direction * (slides.firstElementChild.offsetWidth + gap) });
  };

  previous.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  slides.addEventListener('scroll', update, { passive: true });
  new ResizeObserver(update).observe(slides);
}

document.querySelectorAll('[data-carousel]').forEach(setUpCarousel);

// Theme editor: set up again after an edit, and show the slide being edited.
document.addEventListener('shopify:section:load', (event) => {
  event.target.querySelectorAll('[data-carousel]').forEach(setUpCarousel);
});
document.addEventListener('shopify:block:select', (event) => {
  event.target.scrollIntoView({ block: 'nearest', inline: 'start' });
});

// Gift card for someone else: the fields appear, and are sent, only when the box is ticked.
const recipient = document.querySelector('[data-recipient]');
if (recipient) {
  const toggle = recipient.querySelector('[data-recipient-toggle]');
  const fields = recipient.querySelector('fieldset');
  const day = recipient.querySelector('[data-send-on]');
  // Today and 90 days ahead, Shopify's limit, as yyyy-mm-dd in the visitor's own time zone.
  const inDays = (days) => {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return date.toLocaleDateString('sv-SE');
  };
  const update = () => {
    fields.hidden = !toggle.checked;
    fields.disabled = !toggle.checked;
  };
  day.min = inDays(0);
  day.max = inDays(90);
  recipient.querySelector('[data-offset]').value = new Date().getTimezoneOffset();
  toggle.addEventListener('change', update);
  recipient.hidden = false;
  update();
}

// Newsletter pop-up. Opens once the visitor has been here a while, never over something they are doing.
const newsletter = () => document.getElementById('Newsletter');
// Browsers that block storage simply forget: the pop-up then never opens by itself.
const remember = (store, key, value) => {
  try {
    if (value !== undefined) window[store].setItem(key, value);
    return window[store].getItem(key);
  } catch {
    return null;
  }
};

function setUpNewsletter() {
  const popup = newsletter();
  if (!popup) return;

  document.querySelectorAll('[data-newsletter-open]').forEach((button) => {
    button.hidden = false;
    button.onclick = () => newsletter()?.showModal();
  });
  popup.addEventListener('click', (event) => {
    if (event.target === popup) popup.close();
  });
  if (window.Shopify?.designMode) return;

  popup.addEventListener('close', () => {
    if (remember('localStorage', 'newsletter') !== 'done') remember('localStorage', 'newsletter', Date.now());
  });

  // Back from sending the form: show the thank-you, or what went wrong.
  if (popup.querySelector('[data-posted]')) {
    if (!popup.querySelector('#NewsletterEmail')) remember('localStorage', 'newsletter', 'done');
    const url = new URL(location.href);
    url.searchParams.delete('customer_posted');
    url.hash = '';
    history.replaceState(null, '', url);
    popup.showModal();
    return;
  }

  const arrived = Number(remember('sessionStorage', 'arrived') || remember('sessionStorage', 'arrived', Date.now()));
  const closed = remember('localStorage', 'newsletter');
  const resting = closed === 'done' || Date.now() - Number(closed) < popup.dataset.days * 86400000;
  if (!arrived || !popup.dataset.delay || resting) return;

  const openWhenFree = () => {
    if (!popup.isConnected) return;
    if (remember('localStorage', 'newsletter') !== closed) return;
    const cookies = document.getElementById('shopify-pc__banner');
    const busy = document.hidden || document.querySelector('dialog[open]') || cookies?.getClientRects().length
      || document.activeElement?.matches('input, textarea, select');
    if (busy) setTimeout(openWhenFree, 5000);
    else popup.showModal();
  };
  setTimeout(openWhenFree, Math.max(3000, arrived + popup.dataset.delay * 1000 - Date.now()));
}
setUpNewsletter();

// Theme editor: the pop-up is open while its section is selected.
document.addEventListener('shopify:section:load', (event) => {
  if (event.target.contains(newsletter())) setUpNewsletter();
});
document.addEventListener('shopify:section:select', (event) => {
  if (event.target.contains(newsletter()) && !newsletter().open) newsletter().showModal();
});
document.addEventListener('shopify:section:deselect', (event) => {
  if (event.target.contains(newsletter())) newsletter().close();
});
}
