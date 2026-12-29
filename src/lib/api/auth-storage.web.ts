// Where the login is saved on the web: the browser's own localStorage. Owner: Theeksha.
// While the page is being prepared on the server there is no browser storage, so nothing is
// saved there; the browser takes over as soon as the page opens.

type SimpleStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

const memory = new Map<string, string>();
const serverStorage: SimpleStorage = {
  getItem: (key) => memory.get(key) ?? null,
  setItem: (key, value) => {
    memory.set(key, value);
  },
  removeItem: (key) => {
    memory.delete(key);
  },
};

export const authStorage: SimpleStorage =
  typeof window !== 'undefined' && window.localStorage ? window.localStorage : serverStorage;
