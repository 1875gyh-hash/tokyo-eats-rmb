(() => {
  const list = document.querySelector('.restaurant-list');
  if (!list) return;
  const cards = Array.from(list.querySelectorAll('article.restaurant-card'));
  const resultCount = document.querySelector('.results-head strong');
  const search = document.querySelector('.searchbox input');
  const sort = document.querySelector('.results-head select');
  const priceButtons = Array.from(document.querySelectorAll('.chip-row .chip')).filter((b) => b.textContent.includes('￥'));
  const groupButton = Array.from(document.querySelectorAll('.chip-row .chip')).find((b) => b.textContent.includes('多人友好'));
  const categoryButtons = Array.from(document.querySelectorAll('.category-row .category'));
  const empty = document.createElement('div');
  empty.className = 'offline-empty';
  empty.textContent = '没有符合条件的餐厅，请调整筛选。';
  list.appendChild(empty);

  let query = '';
  let category = '全部';
  let cap = 500;
  let groupOnly = false;
  let sortMode = 'recommended';

  const priceOf = (card) => {
    const price = card.querySelector('.price strong');
    const text = price ? price.textContent : '';
    const matcher = /￥([0-9,]+)/g;
    const nums = [];
    let match;
    while ((match = matcher.exec(text)) !== null) nums.push(Number(match[1].replace(/,/g, '')));
    return nums.length ? Math.max.apply(null, nums) : 500;
  };
  const minutesOf = (card) => Number((card.textContent.match(/约([0-9]+)分钟/) || [])[1] || 99);
  cards.forEach((card, index) => {
    card.dataset.originalOrder = String(index);
    card.dataset.offlinePrice = String(priceOf(card));
  });

  const render = () => {
    const shown = cards.filter((card) => {
      const text = card.textContent.toLowerCase();
      const tags = Array.from(card.querySelectorAll('.tags span')).map((tag) => tag.textContent.trim());
      const isGroup = !!card.querySelector('.group-tag');
      return (!query || text.includes(query)) && (category === '全部' || tags.includes(category)) && Number(card.dataset.offlinePrice) <= cap && (!groupOnly || isGroup);
    });
    shown.sort((a, b) => sortMode === 'distance' ? minutesOf(a) - minutesOf(b) : sortMode === 'price' ? Number(a.dataset.offlinePrice) - Number(b.dataset.offlinePrice) : Number(a.dataset.originalOrder) - Number(b.dataset.originalOrder));
    cards.forEach((card) => { card.style.display = 'none'; });
    shown.forEach((card, index) => {
      card.style.display = '';
      const rank = card.querySelector('.rank');
      if (rank) rank.textContent = String(index + 1).padStart(2, '0');
      list.insertBefore(card, empty);
    });
    empty.style.display = shown.length ? 'none' : 'block';
    if (resultCount) resultCount.textContent = shown.length + ' 家';
  };

  if (search) search.addEventListener('input', () => { query = search.value.trim().toLowerCase(); render(); });
  if (sort) sort.addEventListener('change', () => { sortMode = sort.value; render(); });
  priceButtons.forEach((button) => button.addEventListener('click', () => {
    cap = button.textContent.includes('100以内') ? 100 : button.textContent.includes('200以内') ? 200 : button.textContent.includes('350以内') ? 350 : 500;
    priceButtons.forEach((item) => item.classList.toggle('active', item === button));
    render();
  }));
  if (groupButton) groupButton.addEventListener('click', () => {
    groupOnly = !groupOnly;
    groupButton.classList.toggle('active', groupOnly);
    groupButton.setAttribute('aria-pressed', String(groupOnly));
    render();
  });
  categoryButtons.forEach((button) => button.addEventListener('click', () => {
    category = button.textContent.trim();
    categoryButtons.forEach((item) => item.classList.toggle('active', item === button));
    render();
  }));
  const showCopied = (button) => {
    button.textContent = '已复制 ✓';
    setTimeout(() => { button.textContent = '复制日文店名'; }, 1200);
  };
  const copyWithFallback = (text, button) => {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    try { document.execCommand('copy'); showCopied(button); } catch (error) {}
    document.body.removeChild(textarea);
  };
  document.querySelectorAll('.copy-action').forEach((button) => button.addEventListener('click', () => {
    const card = button.closest('.restaurant-card');
    const nameElement = card ? card.querySelector('.japanese-name') : null;
    const name = nameElement ? nameElement.textContent : '';
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(name).then(() => showCopied(button)).catch(() => copyWithFallback(name, button));
    } else {
      copyWithFallback(name, button);
    }
  }));
  document.querySelectorAll('.xhs-action[data-xhs-app]').forEach((link) => link.addEventListener('click', (event) => {
    const isTouchApple = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || isTouchApple;
    if (!isMobile) return;
    event.preventDefault();
    const appHref = link.dataset.xhsApp;
    const webHref = link.dataset.xhsWeb || link.href;
    if (!appHref) { window.location.href = webHref; return; }
    let appOpened = false;
    const markHidden = () => { if (document.hidden) appOpened = true; };
    const markPageHidden = () => { appOpened = true; };
    document.addEventListener('visibilitychange', markHidden);
    window.addEventListener('pagehide', markPageHidden, { once: true });
    window.location.href = appHref;
    window.setTimeout(() => {
      document.removeEventListener('visibilitychange', markHidden);
      window.removeEventListener('pagehide', markPageHidden);
      if (!appOpened && document.visibilityState === 'visible') window.location.href = webHref;
    }, 1600);
  }));
  render();
})();
