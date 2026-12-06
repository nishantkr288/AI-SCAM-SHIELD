/**
 * Lightweight in-memory Firestore mock supporting doc get/set(merge),
 * collection queries (where/orderBy/limit), and runTransaction().
 */
export const createMockFirestore = () => {
  const store = new Map();

  const getColMap = (name) => {
    if (!store.has(name)) store.set(name, new Map());
    return store.get(name);
  };

  const makeDocRef = (colName, docId) => ({
    colName,
    id: docId,
    async get() {
      const data = getColMap(colName).get(docId);
      return {
        exists: data !== undefined,
        data: () => (data ? structuredClone(data) : undefined),
      };
    },
    async set(data, options = {}) {
      const col = getColMap(colName);
      if (options.merge && col.has(docId)) {
        col.set(docId, { ...col.get(docId), ...structuredClone(data) });
      } else {
        col.set(docId, structuredClone(data));
      }
    },
  });

  const makeQuery = (colName, filters = [], sortField = null, sortDir = 'asc', limitCount = null) => ({
    where(field, op, value) {
      return makeQuery(colName, [...filters, { field, op, value }], sortField, sortDir, limitCount);
    },
    orderBy(field, dir = 'asc') {
      return makeQuery(colName, filters, field, dir, limitCount);
    },
    limit(n) {
      return makeQuery(colName, filters, sortField, sortDir, n);
    },
    async get() {
      let docs = Array.from(getColMap(colName).values()).map((d) => structuredClone(d));
      for (const f of filters) {
        if (f.op === '==') {
          docs = docs.filter((d) => d[f.field] === f.value);
        }
      }
      if (sortField) {
        docs.sort((a, b) => {
          const av = a[sortField] || '';
          const bv = b[sortField] || '';
          return sortDir === 'desc' ? (bv > av ? 1 : -1) : av > bv ? 1 : -1;
        });
      }
      if (limitCount !== null) {
        docs = docs.slice(0, limitCount);
      }
      return {
        docs: docs.map((d) => ({ data: () => d })),
      };
    },
  });

  return {
    collection(name) {
      return {
        doc: (id) => makeDocRef(name, id),
        where: (field, op, value) => makeQuery(name, [{ field, op, value }]),
      };
    },
    async runTransaction(fn) {
      const tx = {
        get: (ref) => ref.get(),
        set: (ref, data, opts) => {
          const col = getColMap(ref.colName);
          if (opts?.merge && col.has(ref.id)) {
            col.set(ref.id, { ...col.get(ref.id), ...structuredClone(data) });
          } else {
            col.set(ref.id, structuredClone(data));
          }
        },
      };
      return fn(tx);
    },
  };
};
