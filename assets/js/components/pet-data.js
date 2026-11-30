// PetCare — Estado temporal de las fichas de mascotas
(function () {
  const STORAGE_KEY = 'petcare.session.pets.v1';
  let feedbackTimer = 0;
  const DEFAULT_PETS = [
    { id: 'luna', name: 'Luna', species: 'Perro', breed: 'Golden Retriever', birthDate: '2023-09-12', weight: '28', sex: 'Hembra', microchip: '985 121 234 567 890' },
    { id: 'tobias', name: 'Tobias', species: 'Gato', breed: 'Persa', birthDate: '', weight: '5', sex: 'Macho', microchip: '' },
    { id: 'pelusa', name: 'Pelusa', species: 'Gato', breed: 'Angora', birthDate: '', weight: '4', sex: 'Hembra', microchip: '' }
  ];

  function getStorage() {
    try {
      return window.sessionStorage;
    } catch (error) {
      throw new Error('El almacenamiento temporal no está disponible en este navegador.');
    }
  }

  function getPets() {
    const storage = getStorage();
    let stored;
    try {
      stored = storage.getItem(STORAGE_KEY);
    } catch (error) {
      throw new Error('No se pudo leer el almacenamiento temporal de esta pestaña.');
    }
    if (stored === null) return DEFAULT_PETS.map((pet) => Object.assign({}, pet));

    let pets;
    try {
      pets = JSON.parse(stored);
    } catch (error) {
      throw new Error('No se pudieron leer las fichas temporales. Cierra y vuelve a abrir la pestaña para reiniciar la sesión.');
    }

    if (!Array.isArray(pets) || pets.some((pet) => !pet || typeof pet.id !== 'string' || typeof pet.name !== 'string')) {
      throw new Error('El formato de las fichas temporales no es válido. Cierra y vuelve a abrir la pestaña para reiniciar la sesión.');
    }
    return pets;
  }

  function getPet(id) {
    return getPets().find((pet) => pet.id === id) || null;
  }

  function savePet(values, id) {
    const pets = getPets();
    const petId = id || 'mascota-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    const pet = Object.assign({}, values, { id: petId });
    const existingIndex = pets.findIndex((item) => item.id === petId);

    if (id && existingIndex === -1) {
      throw new Error('No se encontró la mascota que quieres actualizar.');
    }
    if (existingIndex === -1) pets.push(pet);
    else pets[existingIndex] = pet;

    try {
      getStorage().setItem(STORAGE_KEY, JSON.stringify(pets));
    } catch (error) {
      throw new Error('No se pudo guardar la ficha en la sesión actual. Libera espacio del navegador e inténtalo de nuevo.');
    }
    return pet;
  }

  function setText(element, value) {
    if (element) element.textContent = value || 'Sin información';
  }

  function makePetLink(pet, label, page) {
    const link = document.createElement('a');
    link.className = 'button button--secondary button--sm';
    link.href = page + '?id=' + encodeURIComponent(pet.id);
    link.textContent = label;
    return link;
  }

  function makePetItem(pet, index) {
    const item = document.createElement('article');
    item.className = 'screen-pet-list__item';
    item.dataset.petId = pet.id;

    const avatar = document.createElement('span');
    avatar.className = 'pet-card__avatar pet-card__avatar--' + ['success', 'info', 'teal', 'warning'][index % 4];
    avatar.setAttribute('aria-hidden', 'true');
    avatar.textContent = pet.name.slice(0, 2).toLocaleUpperCase('es-CO');

    const details = document.createElement('div');
    details.className = 'screen-pet-list__details';
    const name = document.createElement('h2');
    name.className = 'screen-pet-list__name';
    const meta = document.createElement('p');
    meta.className = 'screen-pet-list__meta';
    details.append(name, meta);

    const badge = document.createElement('span');
    badge.className = 'badge badge--success';
    badge.textContent = 'Perfil activo';

    item.append(avatar, details, badge, makePetLink(pet, 'Ver ficha', 'dueno-mascota-detalle.html'));
    updatePetItem(item, pet);
    return item;
  }

  function updatePetItem(item, pet) {
    const name = item.querySelector('.screen-pet-list__name');
    const meta = item.querySelector('.screen-pet-list__meta');
    const avatar = item.querySelector('.pet-card__avatar');
    if (name) name.textContent = pet.name + (pet.sex ? ' · ' + pet.sex : '');
    setText(meta, [pet.species, pet.breed, pet.weight ? pet.weight + ' kg' : ''].filter(Boolean).join(' · '));
    if (avatar) avatar.textContent = pet.name.slice(0, 2).toLocaleUpperCase('es-CO');
    if (!item.querySelector('a[href*="dueno-mascota-detalle.html"]')) {
      item.appendChild(makePetLink(pet, 'Ver ficha', 'dueno-mascota-detalle.html'));
    } else {
      item.querySelector('a[href*="dueno-mascota-detalle.html"]').href =
        'dueno-mascota-detalle.html?id=' + encodeURIComponent(pet.id);
    }
  }

  function renderPetList(pets) {
    const list = document.querySelector('[data-pet-list]');
    if (!list) return;

    const currentItems = Array.from(list.querySelectorAll('[data-pet-id]'));
    pets.forEach((pet, index) => {
      let item = currentItems.find((candidate) => candidate.dataset.petId === pet.id);
      if (!item) {
        item = makePetItem(pet, index);
        list.appendChild(item);
      } else {
        updatePetItem(item, pet);
      }
    });

    const profile = document.querySelector('[data-pet-profile]');
    const featuredPet = pets.find((pet) => pet.id === 'luna');
    if (profile && featuredPet) {
      setText(profile.querySelector('[data-pet-profile-name]'), featuredPet.name);
      setText(profile.querySelector('.pet-card__details'), [featuredPet.species, featuredPet.breed].filter(Boolean).join(' · '));
      setText(profile.querySelector('[data-pet-profile-species]'), [featuredPet.species, featuredPet.breed].filter(Boolean).join(' · '));
      const birthDate = featuredPet.birthDate
        ? new Date(featuredPet.birthDate + 'T00:00:00').toLocaleDateString('es-CO', { year: 'numeric', month: 'long', day: 'numeric' })
        : '';
      setText(profile.querySelector('[data-pet-profile-birth-date]'), birthDate);
      setText(profile.querySelector('[data-pet-profile-weight]'), [featuredPet.sex, featuredPet.weight ? featuredPet.weight + ' kg' : ''].filter(Boolean).join(' · '));
      setText(profile.querySelector('[data-pet-profile-microchip]'), featuredPet.microchip);
      const editLink = profile.querySelector('.card__actions a[href*="dueno-mascota-editar.html"]');
      if (editLink) editLink.href = 'dueno-mascota-editar.html?id=' + encodeURIComponent(featuredPet.id);
    }
  }

  function showFeedback(message, isError) {
    let feedback = document.querySelector('[data-screen-feedback]');
    if (!feedback) {
      feedback = document.createElement('p');
      feedback.className = 'screen-feedback';
      feedback.setAttribute('aria-atomic', 'true');
      feedback.dataset.screenFeedback = '';
      document.body.appendChild(feedback);
    }
    feedback.setAttribute('role', isError ? 'alert' : 'status');
    feedback.setAttribute('aria-live', isError ? 'assertive' : 'polite');
    feedback.classList.toggle('screen-feedback--error', Boolean(isError));
    feedback.textContent = message;
    feedback.hidden = false;
    window.clearTimeout(feedbackTimer);
    if (!isError) {
      feedbackTimer = window.setTimeout(() => {
        feedback.hidden = true;
      }, 4000);
    }
  }

  function renderDetail(pet) {
    const container = document.querySelector('[data-pet-detail]');
    if (!container) return;
    if (!pet) {
      const missing = document.querySelector('[data-pet-missing]');
      if (missing) missing.hidden = false;
      container.hidden = true;
      return;
    }

    container.hidden = false;
    setText(container.querySelector('[data-pet-name]'), pet.name);
    setText(container.querySelector('[data-pet-summary]'), [pet.species, pet.breed].filter(Boolean).join(' · '));
    const birthDate = pet.birthDate
      ? new Date(pet.birthDate + 'T00:00:00').toLocaleDateString('es-CO', { year: 'numeric', month: 'long', day: 'numeric' })
      : '';
    setText(container.querySelector('[data-pet-birth-date]'), birthDate);
    setText(container.querySelector('[data-pet-weight]'), pet.weight ? pet.weight + ' kg' : '');
    setText(container.querySelector('[data-pet-sex]'), pet.sex);
    setText(container.querySelector('[data-pet-microchip]'), pet.microchip);

    const avatar = container.querySelector('[data-pet-avatar]');
    if (avatar) avatar.textContent = pet.name.slice(0, 2).toLocaleUpperCase('es-CO');
    const editLink = container.querySelector('[data-pet-edit-link]');
    if (editLink) editLink.href = 'dueno-mascota-editar.html?id=' + encodeURIComponent(pet.id);
  }

  function fillEditor(form, pet) {
    form.elements.namedItem('name').value = pet.name || '';
    form.elements.namedItem('species').value = pet.species || '';
    form.elements.namedItem('breed').value = pet.breed || '';
    form.elements.namedItem('birthDate').value = pet.birthDate || '';
    form.elements.namedItem('weight').value = pet.weight || '';
    form.elements.namedItem('sex').value = pet.sex || '';
    form.elements.namedItem('microchip').value = pet.microchip || '';
  }

  function initPetData() {
    const params = new URLSearchParams(window.location.search);
    const petId = params.get('id');
    const list = document.querySelector('[data-pet-list]');
    const detail = document.querySelector('[data-pet-detail]');
    const form = document.querySelector('[data-pet-form]');
    const petCount = document.querySelector('[data-pet-count]');

    if (list || detail || form || petCount) {
      try {
        const pets = getPets();
        renderPetList(pets);
        if (petCount) petCount.textContent = String(pets.length);
        if (detail) renderDetail(pets.find((pet) => pet.id === petId) || null);
        if (detail && params.get('saved') === '1') {
          showFeedback('Los cambios de la ficha se guardaron en esta pestaña.');
        }
        if (form && form.dataset.petMode === 'edit') {
          const pet = pets.find((item) => item.id === petId);
          if (pet) {
            form.dataset.petId = pet.id;
            fillEditor(form, pet);
          } else {
            const missing = document.querySelector('[data-pet-missing]');
            if (missing) missing.hidden = false;
            form.hidden = true;
          }
        }
      } catch (error) {
        showFeedback(error.message, true);
        if (form) form.hidden = true;
      }
    }

    document.addEventListener('submit', (event) => {
      const petForm = event.target.closest('[data-pet-form]');
      if (!petForm) return;
      event.preventDefault();
      if (!petForm.checkValidity()) {
        petForm.reportValidity();
        return;
      }

      const values = new FormData(petForm);
      const petData = {
        name: String(values.get('name') || '').trim(),
        species: String(values.get('species') || ''),
        breed: String(values.get('breed') || '').trim(),
        birthDate: String(values.get('birthDate') || ''),
        weight: String(values.get('weight') || ''),
        sex: String(values.get('sex') || ''),
        microchip: String(values.get('microchip') || '').trim()
      };

      try {
        const savedPet = savePet(petData, petForm.dataset.petMode === 'edit' ? petForm.dataset.petId : '');
        if (petForm.dataset.petMode === 'edit') {
          window.location.href = 'dueno-mascota-detalle.html?id=' + encodeURIComponent(savedPet.id) + '&saved=1';
          return;
        }

        renderPetList(getPets());
        petForm.reset();
        showFeedback('Ficha de ' + savedPet.name + ' guardada en esta pestaña. Se borrará al cerrarla.');
        const closeButton = petForm.querySelector('[data-modal-close]');
        if (closeButton) closeButton.click();
      } catch (error) {
        showFeedback(error.message, true);
      }
    });
  }

  window.PetCare = window.PetCare || {};
  window.PetCare.petData = { getPets, getPet, savePet };
  window.PetCare.initPetData = initPetData;
})();
