// Configuración de la API y estado inicial

const baseUrl = 'https://api.thecatapi.com/v1';
const apiKey = 'live_s7srb42Mqtl30pxnSntCwpmtp5VHyPRgOyWNRfsmcNPv5Lu1HN8t8CIZBHRsQFJP';
const imageLimit = 9;
const storageKey = 'cat_favorites';

const state = {
  images: [],
  favorites: [],
  page: 0,
  isLoading: false,
  hasMore: true,
  currentView: 'gallery',
  filters: {
    breed: '',
    mimeTypes: ['jpg', 'png'],
  },
};

// Selección de elementos del DOM

const btnViewGallery = document.getElementById('btn-view-gallery');
const btnViewFavorites = document.getElementById('btn-view-favorites');
const favoritesCount = document.getElementById('favorites-count');
const filterSection = document.getElementById('filters-section');
const filterForm = document.getElementById('filter-form');
const breedSelect = document.getElementById('breed-select');
const errorMessage = document.getElementById('error-message');
const galleryGrid = document.getElementById('gallery-grid');
const loadingSpinner = document.getElementById('loading-spinner');
const scrollSentinel = document.getElementById('scroll-sentinel');
const modal = document.getElementById('cat-details-modal');
const btnCloseModal = document.getElementById('btn-close-modal');
const modalImg = document.getElementById('modal-cat-img');
const modalBreedName = document.getElementById('modal-breed-name');
const modalBreedOrigin = document.getElementById('modal-breed-origin');
const modalBreedTemperament = document.getElementById('modal-breed-temperament');

// Funciones de almacenamiento

function loadFavorites() {
  const storedFavorites = localStorage.getItem(storageKey);
  if (storedFavorites) {
    state.favorites = JSON.parse(storedFavorites);
  }
  updateFavoritesCount();
}

function toggleFavorite(catId) {
  if (isFavorite(catId)) {
    state.favorites = state.favorites.filter((fav) => fav.id !== catId);
  } else {
    const cat = state.images.find((img) => img.id === catId);
    if (cat) state.favorites.push(cat);
  }
  localStorage.setItem(storageKey, JSON.stringify(state.favorites));
  updateFavoritesCount();
}

function isFavorite(imageId) {
  return state.favorites.some(fav => fav.id === imageId);
}

// Funciones de comunicacion con el API

async function fetchBreeds() {
  try {
    const response = await fetch(`${baseUrl}/breeds`, {
      headers: { 'x-api-key': apiKey },
    });
    if (!response.ok) {
      throw new Error('Error al obtener las razas de gatos');
    }
    const breeds = await response.json();
    populateBreedSelect(breeds);
  } catch (error) {
    showError(error.message);
  }
}

async function fetchCats(reset = false) {
  if (state.isLoading || (!reset && !state.hasMore)) return;
  if (reset) {
    state.page = 0;
    state.images = [];
    state.hasMore = true;
    galleryGrid.innerHTML = '';
  }
  hideError();
  showLoading();

  const params = new URLSearchParams({
    limit: imageLimit,
    page: state.page,
    order: 'ASC',
  });
  if (state.filters.breed) {
    params.append('breed_ids', state.filters.breed);
  }
  if (state.filters.mimeTypes.length > 0) {
    params.append('mime_types', state.filters.mimeTypes.join(','));
  }

  try {
    const response = await fetch(`${baseUrl}/images/search?${params.toString()}`, {
      headers: { 'x-api-key': apiKey },
    });
    if (!response.ok) {
      throw new Error('Error al obtener las imágenes de gatos');
    }
    const images = await response.json();
    if (images.length < imageLimit) {
      state.hasMore = false;
    }
    state.images.push(...images);
    renderCats(images);
    state.page++;
  } catch (error) {
    showError(error.message);
  } finally {
    hideLoading();
  }
}

// Funciones de renderizado

function showError(message) {
  errorMessage.textContent = message;
  errorMessage.classList.remove('hidden');
}

function hideError() {
  errorMessage.textContent = '';
  errorMessage.classList.add('hidden');
}

function showLoading() {
  state.isLoading = true;
  loadingSpinner.classList.remove('hidden');
}

function hideLoading() {
  state.isLoading = false;
  loadingSpinner.classList.add('hidden');
}

function populateBreedSelect(breeds) {
  breedSelect.innerHTML = '<option value="">Todas las razas</option>';
  breeds.forEach(breed => {
    const option = document.createElement('option');
    option.value = breed.id;
    option.textContent = breed.name;
    breedSelect.appendChild(option);
  });
}

function renderCats(catsArray) {
  if (catsArray.length === 0 && galleryGrid.children.length === 0) {
    const emptyMsg = state.currentView === 'favorites'
      ? 'Aún no tienes gatos guardados en favoritos.'
      : 'No se encontraron gatos con esos filtros.';
    galleryGrid.innerHTML = `<p>${emptyMsg}</p>`;
    return;
  }

  const fragment = document.createDocumentFragment();
  catsArray.forEach(cat => {
    const catCard = document.createElement('article');
    catCard.classList.add('cat-card');
    catCard.dataset.id = cat.id;
    catCard.innerHTML = `
      <img src="${cat.url}" alt="Gato">
      <button class="details-btn card-btn"> Ver detalles </button>
      <button class="favorite-btn card-btn">
        ${isFavorite(cat.id) ? 'añadido ❤️' : 'añadir a favoritos 🤍'}
      </button>
    `;
    fragment.appendChild(catCard);
  });
  galleryGrid.appendChild(fragment);
}

function openCatModal(catId) {
  const cat = state.images.find(c => c.id === catId) || state.favorites.find(c => c.id === catId);
  if (!cat) return;

  modalImg.src = cat.url;
  const breedInfo = cat.breeds && cat.breeds[0];
  modalBreedName.textContent = breedInfo ? breedInfo.name : 'Desconocida';
  modalBreedOrigin.textContent = breedInfo ? breedInfo.origin : 'Desconocida';
  modalBreedTemperament.textContent = breedInfo ? breedInfo.temperament : 'Desconocido';
  modal.showModal();
}

function updateFavoritesCount() {
  const count = state.favorites.length;
  favoritesCount.textContent = count;
}

function renderCurrentView() {
  galleryGrid.innerHTML = '';

  const cats = state.currentView === 'favorites'
    ? state.favorites
    : state.images;

  renderCats(cats);
}


// Manejadores de eventos

function handleGridClick(event) {
  const catCard = event.target.closest('.cat-card');
  if (!catCard) return;
  const catId = catCard.dataset.id;
  if (event.target.closest('.favorite-btn')) {
    toggleFavorite(catId);
    renderCurrentView();
      if (state.currentView === 'favorites') {
        catCard.remove();
        if (state.favorites.length === 0) {
          renderCats([]);
        }
      }
  } else if (event.target.closest('.details-btn')) {
    openCatModal(catId);
  }
}

function handleFilterChange(event) {
  const formData = new FormData(filterForm);
  state.filters.breed = formData.get('breed') || '';
  state.filters.mimeTypes = formData.getAll('mime_types');
  fetchCats(true);
}

function switchView(view) {
  if (state.currentView === view) return;
  state.currentView = view;
  galleryGrid.innerHTML = '';
  if (view === 'gallery') {
    btnViewGallery.classList.add('active');
    btnViewFavorites.classList.remove('active');
    filterSection.classList.remove('hidden');
    scrollSentinel.classList.remove('hidden');
    if (state.images.length === 0) {
      fetchCats(true);
    } else {
      renderCats(state.images);
    }
  } else if (view === 'favorites') {
    btnViewGallery.classList.remove('active');
    btnViewFavorites.classList.add('active');
    filterSection.classList.add('hidden');
    scrollSentinel.classList.add('hidden');
    renderCats(state.favorites);
  }
}

function handleInfiniteScroll() {
  const intersectionObserver = new IntersectionObserver((entries) => {
    if (entries[0].isIntersecting && state.currentView === 'gallery' && !state.isLoading && state.hasMore) {
      fetchCats(false);
    }
  });
  intersectionObserver.observe(scrollSentinel);
}

function handleModalClose(event) {
  if (event.target === modal || event.target.closest('#btn-close-modal')) {
    modal.close();
  }
}

// Inicialización de la aplicación

function init() {
  loadFavorites();
  fetchBreeds();
  fetchCats(true);
  handleInfiniteScroll();

  btnViewGallery.addEventListener('click', () => switchView('gallery'));
  btnViewFavorites.addEventListener('click', () => switchView('favorites'));
  galleryGrid.addEventListener('click', handleGridClick);
  filterForm.addEventListener('change', handleFilterChange);
  modal.addEventListener('click', handleModalClose);
}

document.addEventListener('DOMContentLoaded', init);