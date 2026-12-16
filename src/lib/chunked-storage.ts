export type AsyncKeyValueStore = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  deleteItem: (key: string) => Promise<void>;
};

const COUNT_SUFFIX = '.chunks';
const CHUNK_SUFFIX = '.chunk.';
const MAX_CHUNKS = 64;

function parseCount(value: string | null): number {
  if (!value) {
    return 0;
  }

  const count = Number(value);
  return Number.isInteger(count) && count >= 1 && count <= MAX_CHUNKS ? count : 0;
}

export function createChunkedStorage(store: AsyncKeyValueStore, chunkSize = 500) {
  if (!Number.isInteger(chunkSize) || chunkSize < 1) {
    throw new Error('chunkSize must be a positive integer');
  }

  const countKey = (key: string) => `${key}${COUNT_SUFFIX}`;
  const dataKey = (key: string, index: number) => `${key}${CHUNK_SUFFIX}${index}`;

  return {
    async getItem(key: string): Promise<string | null> {
      const count = parseCount(await store.getItem(countKey(key)));
      if (count === 0) {
        return null;
      }

      const chunks = await Promise.all(
        Array.from({ length: count }, (_, index) => store.getItem(dataKey(key, index)))
      );
      if (chunks.some((chunk) => chunk === null)) {
        return null;
      }

      return chunks.join('');
    },

    async setItem(key: string, value: string): Promise<void> {
      const previousCount = parseCount(await store.getItem(countKey(key)));
      const chunks: string[] = [];

      let offset = 0;
      while (offset < value.length) {
        let end = Math.min(offset + chunkSize, value.length);
        const last = value.charCodeAt(end - 1);
        if (end < value.length && end - offset > 1 && last >= 0xd800 && last <= 0xdbff) {
          end -= 1;
        }
        chunks.push(value.slice(offset, end));
        offset = end;
      }
      if (chunks.length === 0) {
        chunks.push('');
      }
      if (chunks.length > MAX_CHUNKS) {
        throw new Error('Stored value is too large');
      }

      await Promise.all(chunks.map((chunk, index) => store.setItem(dataKey(key, index), chunk)));
      await store.setItem(countKey(key), String(chunks.length));

      const staleDeletes: Promise<void>[] = [];
      for (let index = chunks.length; index < previousCount; index += 1) {
        staleDeletes.push(store.deleteItem(dataKey(key, index)));
      }
      await Promise.all(staleDeletes);
    },

    async removeItem(key: string): Promise<void> {
      const previousCount = parseCount(await store.getItem(countKey(key)));
      const deletes: Promise<void>[] = [store.deleteItem(countKey(key))];

      for (let index = 0; index < previousCount; index += 1) {
        deletes.push(store.deleteItem(dataKey(key, index)));
      }

      await Promise.all(deletes);
    },
  };
}
