// CarFinder - filtering, favorites, brand-logo placeholders, and Wikimedia Commons images
// Requires data.js (carDataArray) to be loaded first

(function () {
  'use strict';

  let cars = [];
  let likedIds = new Set();
  let showOnlyLiked = false;

  // Elements
  const carsGrid = document.getElementById('carsGrid');
  const resultsCount = document.getElementById('resultsCount');
  const brandFilter = document.getElementById('brandFilter');
  const modelFilter = document.getElementById('modelFilter');
  const yearMin = document.getElementById('yearMin');
  const yearMax = document.getElementById('yearMax');
  const priceMin = document.getElementById('priceMin');
  const priceMax = document.getElementById('priceMax');
  const mileageMax = document.getElementById('mileageMax');
  const colorFilter = document.getElementById('colorFilter');
  const conditionFilter = document.getElementById('conditionFilter');
  const stateFilter = document.getElementById('stateFilter');
  const resetBtn = document.getElementById('resetFilters');
  const favoritesToggle = document.getElementById('favoritesToggle');
  const favCount = document.getElementById('favCount');

  // ---------- Init ----------
  function init() {
    if (typeof carDataArray === 'undefined' || !Array.isArray(carDataArray)) {
      carsGrid.innerHTML = '<div class="no-results">Error loading cars data. Make sure data.js is in the same folder and loaded before script.js.</div>';
      resultsCount.textContent = '0 cars';
      return;
    }
    cars = carDataArray;
    loadLikes();
    populateFilterOptions();
    bindEvents();
    render();
  }

  // ---------- Favorites (localStorage) ----------
  function loadLikes() {
    try {
      const saved = JSON.parse(localStorage.getItem('carfinder_likes') || '[]');
      likedIds = new Set(saved);
    } catch (e) {
      likedIds = new Set();
    }
    updateFavCount();
  }

  function saveLikes() {
    try {
      localStorage.setItem('carfinder_likes', JSON.stringify([...likedIds]));
    } catch (e) {
      // localStorage unavailable (private mode) - likes won't persist
    }
  }

  function toggleLike(id) {
    if (likedIds.has(id)) {
      likedIds.delete(id);
    } else {
      likedIds.add(id);
    }
    saveLikes();
    updateFavCount();
    render();
  }

  function updateFavCount() {
    favCount.textContent = likedIds.size;
  }

  // ---------- Brand logos (placeholder) ----------
  // Free car-logos-dataset served via jsDelivr CDN. Brands not in the dataset
  // fall back to a text placeholder via the img onerror handler.
  const LOGO_SLUGS = {
    'Land': 'land-rover' // dataset lists Land Rover under this slug
  };

  function logoURL(car) {
    const slug = LOGO_SLUGS[car.brand] || car.brand.toLowerCase();
    return 'https://cdn.jsdelivr.net/gh/filippofilip95/car-logos-dataset@master/logos/optimized/' + slug + '.png';
  }

  function placeholderURL(car) {
    return 'https://placehold.co/400x280/1e3c72/ffffff?text=' + encodeURIComponent(car.brand + ' ' + car.model);
  }

  // ---------- Wikimedia Commons images ----------
  // Lazy-loads a real photo per brand+model+year, caches results in localStorage,
  // keeps the logo placeholder when nothing is found or the request fails.
  const memCache = {};
  const pending = {};
  let fetchQueue = [];
  let activeFetches = 0;
  const MAX_CONCURRENT_FETCHES = 4;

  function cacheGet(key) {
    if (key in memCache) return memCache[key];
    try {
      const v = localStorage.getItem('carimg_' + key);
      if (v !== null) memCache[key] = v;
      return v;
    } catch (e) {
      return null;
    }
  }

  function cacheSet(key, val) {
    memCache[key] = val;
    try {
      localStorage.setItem('carimg_' + key, val);
    } catch (e) {
      // storage full or unavailable - in-memory cache still works this session
    }
  }

  function pumpQueue() {
    while (activeFetches < MAX_CONCURRENT_FETCHES && fetchQueue.length > 0) {
      const job = fetchQueue.shift();
      activeFetches++;
      job().finally(() => {
        activeFetches--;
        pumpQueue();
      });
    }
  }

  function fetchCommonsImage(query) {
    if (pending[query]) return pending[query];
    pending[query] = new Promise(resolve => {
      fetchQueue.push(async () => {
        try {
          const url = 'https://commons.wikimedia.org/w/api.php' +
            '?action=query&format=json&formatversion=2&origin=*' +
            '&generator=search&gsrnamespace=6&gsrlimit=1' +
            '&gsrsearch=' + encodeURIComponent(query + ' filetype:bitmap') +
            '&prop=imageinfo&iiprop=url&iiurlwidth=400';
          const res = await fetch(url);
          const data = await res.json();
          let found = null;
          if (data && data.query && data.query.pages && data.query.pages.length > 0) {
            const info = data.query.pages[0].imageinfo;
            if (info && info[0]) found = info[0].thumburl || info[0].url;
          }
          resolve(found);
        } catch (e) {
          resolve(null);
        } finally {
          delete pending[query];
        }
      });
      pumpQueue();
    });
    return pending[query];
  }

  function swapToPhoto(img, url) {
    // Preload first so we never leave a broken image on screen
    const probe = new Image();
    probe.onload = () => {
      img.src = url;
      img.classList.remove('logo-mode');
    };
    probe.src = url;
  }

  function loadCarImage(img) {
    const query = img.dataset.query;
    if (!query) return;
    const cached = cacheGet(query);
    if (cached === 'none') return; // known miss - keep logo placeholder
    if (cached) {
      swapToPhoto(img, cached);
      return;
    }
    fetchCommonsImage(query).then(url => {
      if (url) {
        cacheSet(query, url);
        swapToPhoto(img, url);
      } else {
        cacheSet(query, 'none');
      }
    });
  }

  const imageObserver = (typeof IntersectionObserver !== 'undefined')
    ? new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            imageObserver.unobserve(entry.target);
            loadCarImage(entry.target);
          }
        });
      }, { rootMargin: '200px' })
    : null;

  function observeImages() {
    carsGrid.querySelectorAll('img[data-query]').forEach(img => {
      if (imageObserver) {
        imageObserver.observe(img);
      } else {
        loadCarImage(img);
      }
    });
  }

  // ---------- Filters ----------
  function populateFilterOptions() {
    fillSelect(brandFilter, unique(cars.map(c => c.brand)));
    fillSelect(modelFilter, unique(cars.map(c => c.model)));
    fillSelect(colorFilter, unique(cars.map(c => c.color)));
    fillSelect(conditionFilter, unique(cars.map(c => c.condition)));
    fillSelect(stateFilter, unique(cars.map(c => c.state)));
  }

  function unique(arr) {
    return [...new Set(arr.filter(Boolean))].sort();
  }

  function fillSelect(select, values) {
    // Keep the first "All ..." option
    select.length = 1;
    values.forEach(v => {
      const opt = document.createElement('option');
      opt.value = v;
      opt.textContent = v;
      select.appendChild(opt);
    });
  }

  function updateModelOptions() {
    const brand = brandFilter.value;
    const models = brand
      ? unique(cars.filter(c => c.brand === brand).map(c => c.model))
      : unique(cars.map(c => c.model));
    const current = modelFilter.value;
    fillSelect(modelFilter, models);
    if (models.includes(current)) modelFilter.value = current;
  }

  function filterCars() {
    return cars.filter(car => {
      if (showOnlyLiked && !likedIds.has(car.id)) return false;
      if (brandFilter.value && car.brand !== brandFilter.value) return false;
      if (modelFilter.value && car.model !== modelFilter.value) return false;
      if (yearMin.value && car.year < Number(yearMin.value)) return false;
      if (yearMax.value && car.year > Number(yearMax.value)) return false;
      if (priceMin.value && car.price < Number(priceMin.value)) return false;
      if (priceMax.value && car.price > Number(priceMax.value)) return false;
      if (mileageMax.value && car.mileage > Number(mileageMax.value)) return false;
      if (colorFilter.value && car.color !== colorFilter.value) return false;
      if (conditionFilter.value && car.condition !== conditionFilter.value) return false;
      if (stateFilter.value && car.state !== stateFilter.value) return false;
      return true;
    });
  }

  function resetFilters() {
    brandFilter.value = '';
    colorFilter.value = '';
    conditionFilter.value = '';
    stateFilter.value = '';
    yearMin.value = '';
    yearMax.value = '';
    priceMin.value = '';
    priceMax.value = '';
    mileageMax.value = '';
    updateModelOptions();
    modelFilter.value = '';
    render();
  }

  // ---------- Rendering ----------
  const MAX_RENDER = 200; // render at most this many cards at once for performance

  function render() {
    const filtered = filterCars();
    const shown = filtered.slice(0, MAX_RENDER);
    let countText = filtered.length + ' car' + (filtered.length === 1 ? '' : 's') + ' found';
    if (filtered.length > MAX_RENDER) countText += ' (showing first ' + MAX_RENDER + ' — use filters to narrow down)';
    resultsCount.textContent = countText;

    if (filtered.length === 0) {
      carsGrid.innerHTML = '<div class="no-results">No cars match your filters. Try adjusting them.</div>';
      return;
    }

    carsGrid.innerHTML = shown.map(carCardHTML).join('');

    carsGrid.querySelectorAll('.like-btn').forEach(btn => {
      btn.addEventListener('click', () => toggleLike(Number(btn.dataset.id)));
    });

    observeImages();
  }

  function carCardHTML(car) {
    const liked = likedIds.has(car.id);
    const query = car.year + ' ' + car.brand + ' ' + car.model;
    const badgeClass = 'badge-' + String(car.condition || '').toLowerCase().replace(/[^a-z]/g, '');
    const placeholder = placeholderURL(car);
    return (
      '<article class="car-card">' +
        '<div class="car-image">' +
          '<img src="' + logoURL(car) + '" class="logo-mode" data-query="' + escapeHTML(query) + '"' +
            ' onerror="this.onerror=null;this.classList.remove(\'logo-mode\');this.src=\'' + placeholder + '\';"' +
            ' alt="' + escapeHTML(car.brand + ' ' + car.model) + '" loading="lazy">' +
          '<button class="like-btn' + (liked ? ' liked' : '') + '" data-id="' + car.id + '" title="' + (liked ? 'Unlike' : 'Like') + '">♥</button>' +
        '</div>' +
        '<div class="car-body">' +
          '<div class="car-title">' + escapeHTML(car.brand + ' ' + car.model) + '</div>' +
          '<div class="car-price">$' + Number(car.price).toLocaleString() + '</div>' +
          '<div class="car-details">' +
            '<span>📅 ' + car.year + '</span>' +
            '<span>🛣️ ' + Number(car.mileage).toLocaleString() + ' mi</span>' +
            '<span>🎨 ' + escapeHTML(car.color) + '</span>' +
            (car.state ? '<span>📍 ' + escapeHTML(car.state) + '</span>' : '') +
          '</div>' +
          '<span class="badge ' + badgeClass + '">' + escapeHTML(car.condition) + '</span>' +
        '</div>' +
      '</article>'
    );
  }

  function escapeHTML(str) {
    return String(str).replace(/[&<>"']/g, m => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[m]));
  }

  // ---------- Events ----------
  function bindEvents() {
    brandFilter.addEventListener('change', () => { updateModelOptions(); render(); });
    [modelFilter, colorFilter, conditionFilter, stateFilter].forEach(el =>
      el.addEventListener('change', render)
    );
    [yearMin, yearMax, priceMin, priceMax, mileageMax].forEach(el =>
      el.addEventListener('input', render)
    );
    resetBtn.addEventListener('click', resetFilters);
    favoritesToggle.addEventListener('click', () => {
      showOnlyLiked = !showOnlyLiked;
      favoritesToggle.classList.toggle('active', showOnlyLiked);
      render();
    });
  }

  init();
})();
