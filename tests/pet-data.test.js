const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const sourcePath = path.join(__dirname, '..', 'assets', 'js', 'components', 'pet-data.js');
const source = fs.readFileSync(sourcePath, 'utf8');

function createPetApi(options) {
  const values = new Map();
  const storage = {
    getItem(key) {
      if (options && options.failRead) throw new Error('read unavailable');
      return values.has(key) ? values.get(key) : null;
    },
    setItem(key, value) {
      if (options && options.failWrite) throw new Error('quota exceeded');
      values.set(key, value);
    }
  };
  const window = {
    PetCare: {},
    get sessionStorage() {
      if (options && options.failAccess) throw new Error('storage blocked');
      return storage;
    }
  };
  vm.runInNewContext(source, { window, document: {}, URLSearchParams, console });
  return { api: window.PetCare.petData, values };
}

test('returns demonstration pets without writing persistent state', () => {
  const { api, values } = createPetApi();
  const pets = api.getPets();

  assert.equal(pets.length, 3);
  assert.equal(api.getPet('luna').name, 'Luna');
  assert.equal(Object.prototype.hasOwnProperty.call(api.getPet('luna'), 'microchip'), false);
  assert.equal(api.getPet('missing'), null);
  assert.equal(values.size, 0);
});

test('removes unsupported legacy fields when reading and saving a pet', () => {
  const { api, values } = createPetApi();
  values.set('petcare.session.pets.v1', JSON.stringify([
    { id: 'luna', name: 'Luna', species: 'Perro', microchip: 'dato anterior' }
  ]));

  assert.equal(Object.prototype.hasOwnProperty.call(api.getPet('luna'), 'microchip'), false);

  api.savePet({ name: 'Luna', species: 'Perro', microchip: 'dato anterior' }, 'luna');
  assert.equal(JSON.parse(values.get('petcare.session.pets.v1'))[0].microchip, undefined);
});

test('creates and updates a pet in session storage', () => {
  const { api } = createPetApi();
  const created = api.savePet({ name: 'Nube', species: 'Gato', breed: 'Criollo' });

  assert.match(created.id, /^mascota-/);
  assert.equal(api.getPet(created.id).name, 'Nube');

  api.savePet({ name: 'Nube', species: 'Gato', breed: 'Criollo', weight: '3' }, created.id);
  assert.equal(api.getPet(created.id).weight, '3');
  assert.equal(api.getPets().length, 4);
});

test('reports invalid session data instead of silently replacing it', () => {
  const { api, values } = createPetApi();
  values.set('petcare.session.pets.v1', '{invalid');

  assert.throws(() => api.getPets(), /No se pudieron leer las fichas temporales/);
});

test('reports unavailable browser storage and write failures', () => {
  assert.throws(() => createPetApi({ failAccess: true }).api.getPets(), /no está disponible/);
  assert.throws(() => createPetApi({ failRead: true }).api.getPets(), /No se pudo leer/);
  assert.throws(
    () => createPetApi({ failWrite: true }).api.savePet({ name: 'Nube', species: 'Gato' }),
    /No se pudo guardar/
  );
});
