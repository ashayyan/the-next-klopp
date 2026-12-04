// The rebuildable index (ADR 0031, CONTEXT D-01/D-02): `<BUDDY_HOME>/index.sqlite`, never the source
// of truth. Chunks and atoms go into plain tables plus FTS5 (porter stemming); embeddings are cached
// by content hash and model, so a rebuild after a lesson edit only embeds what changed. Vectors are
// held in memory for brute-force cosine (a few hundred rows).
import { type Atom, type Chunk, type Corpus, chunkHash } from "./corpus.ts";
import { type Db, openDb } from "./sqlite.ts";

const SCHEMA_VERSION = "1";

const SCHEMA = `
CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS chunks (
  id TEXT PRIMARY KEY, kind TEXT NOT NULL, label TEXT NOT NULL, href TEXT, title TEXT NOT NULL,
  text TEXT NOT NULL, sources TEXT NOT NULL, contested TEXT, track TEXT, hash TEXT NOT NULL
);
CREATE VIRTUAL TABLE IF NOT EXISTS chunk_fts USING fts5(id UNINDEXED, title, text, tokenize = 'porter unicode61');
CREATE TABLE IF NOT EXISTS atoms (id TEXT PRIMARY KEY, body TEXT NOT NULL, hash TEXT NOT NULL);
CREATE VIRTUAL TABLE IF NOT EXISTS atom_fts USING fts5(id UNINDEXED, text, tokenize = 'porter unicode61');
CREATE TABLE IF NOT EXISTS vectors (hash TEXT NOT NULL, model TEXT NOT NULL, vec BLOB NOT NULL, PRIMARY KEY (hash, model));
`;

const STOPWORDS = new Set(
  (
    "a an and are as at be been but by can could did do does doing for from had has have how i if in into is it its " +
    "me my of on or our so than that the their them then there these they this those to too was we were what when " +
    "where which who whom why will with would you your yours about after again all also any because before being " +
    "between both each few more most much no nor not only other own same should some such very just once tell explain " +
    "please libero mean means say says know"
  ).split(" "),
);

/** An FTS5 query from free text: content words, each quoted (no operators reach FTS), OR-joined. */
export function ftsQuery(text: string): string | null {
  const words = (text.toLowerCase().match(/[\p{L}\p{N}]+(?:[.'’-][\p{L}\p{N}]+)*/gu) ?? [])
    .map((w) => w.replace(/[’']s$/, ""))
    .filter((w) => w.length > 1 && !STOPWORDS.has(w));
  const unique = [...new Set(words)].slice(0, 24);
  if (unique.length === 0) return null;
  return unique.map((w) => `"${w.replace(/"/g, "")}"`).join(" OR ");
}

export function atomText(atom: Atom): string {
  return `Track ${atom.track} ${atom.trackTitle}. ${atom.chapterTitle}. ${atom.title}. ${atom.concepts.join(" ").replace(/-/g, " ")}`;
}

function toBlob(vector: Float32Array): Uint8Array {
  return new Uint8Array(
    vector.buffer.slice(vector.byteOffset, vector.byteOffset + vector.byteLength),
  );
}

function fromBlob(blob: unknown): Float32Array {
  const bytes = blob as Uint8Array;
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new Float32Array(copy.buffer);
}

export interface Store {
  /** Replace the corpus when its hash changed; returns true when it rebuilt. */
  sync(corpus: Corpus): boolean;
  chunk(id: string): Chunk | undefined;
  chunks(): Chunk[];
  atoms(): Atom[];
  /** Chunk ids by BM25 (best first). */
  searchChunks(text: string, limit: number): string[];
  /** Atom ids by BM25 (best first) with the score (lower is better in FTS5). */
  searchAtoms(text: string, limit: number): { id: string; score: number }[];
  /** Cached vectors for these content hashes under a model. */
  vectors(hashes: string[], model: string): Map<string, Float32Array>;
  putVectors(entries: { hash: string; vector: Float32Array }[], model: string): void;
  close(): void;
}

export function openStore(file: string): Store {
  const db: Db = openDb(file);
  db.exec(SCHEMA);
  const version = db.get("SELECT value FROM meta WHERE key = 'schema'")?.value;
  if (version !== SCHEMA_VERSION) {
    db.transaction(() => {
      db.run("DELETE FROM chunks");
      db.run("DELETE FROM chunk_fts");
      db.run("DELETE FROM atoms");
      db.run("DELETE FROM atom_fts");
      db.run("INSERT OR REPLACE INTO meta (key, value) VALUES ('schema', ?)", SCHEMA_VERSION);
      db.run("DELETE FROM meta WHERE key = 'corpus'");
    });
  }

  let chunkCache: Map<string, Chunk> | null = null;
  let atomCache: Atom[] | null = null;

  const loadChunks = (): Map<string, Chunk> => {
    if (chunkCache) return chunkCache;
    chunkCache = new Map();
    for (const row of db.all("SELECT * FROM chunks ORDER BY rowid")) {
      chunkCache.set(String(row.id), {
        id: String(row.id),
        kind: String(row.kind) as Chunk["kind"],
        label: String(row.label),
        href: row.href === null ? null : String(row.href),
        title: String(row.title),
        text: String(row.text),
        sources: JSON.parse(String(row.sources)) as string[],
        contested:
          row.contested === null ? null : (JSON.parse(String(row.contested)) as Chunk["contested"]),
        track: row.track === null ? null : String(row.track),
      });
    }
    return chunkCache;
  };

  return {
    sync(corpus) {
      const current = db.get("SELECT value FROM meta WHERE key = 'corpus'")?.value;
      if (current === corpus.hash) return false;
      db.transaction(() => {
        db.run("DELETE FROM chunks");
        db.run("DELETE FROM chunk_fts");
        db.run("DELETE FROM atoms");
        db.run("DELETE FROM atom_fts");
        for (const c of corpus.chunks) {
          db.run(
            "INSERT INTO chunks (id, kind, label, href, title, text, sources, contested, track, hash) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            c.id,
            c.kind,
            c.label,
            c.href,
            c.title,
            c.text,
            JSON.stringify(c.sources),
            c.contested ? JSON.stringify(c.contested) : null,
            c.track,
            chunkHash(c),
          );
          db.run("INSERT INTO chunk_fts (id, title, text) VALUES (?, ?, ?)", c.id, c.title, c.text);
        }
        for (const a of corpus.atoms) {
          const text = atomText(a);
          db.run(
            "INSERT INTO atoms (id, body, hash) VALUES (?, ?, ?)",
            a.id,
            JSON.stringify(a),
            chunkHash({ title: "atom", text }),
          );
          db.run("INSERT INTO atom_fts (id, text) VALUES (?, ?)", a.id, text);
        }
        db.run("INSERT OR REPLACE INTO meta (key, value) VALUES ('corpus', ?)", corpus.hash);
      });
      chunkCache = null;
      atomCache = null;
      return true;
    },
    chunk: (id) => loadChunks().get(id),
    chunks: () => [...loadChunks().values()],
    atoms() {
      atomCache ??= db
        .all("SELECT body FROM atoms ORDER BY rowid")
        .map((row) => JSON.parse(String(row.body)) as Atom);
      return atomCache;
    },
    searchChunks(text, limit) {
      const query = ftsQuery(text);
      if (query === null) return [];
      // Title words count double: the step heading names what the step teaches.
      return db
        .all(
          "SELECT id FROM chunk_fts WHERE chunk_fts MATCH ? ORDER BY bm25(chunk_fts, 0.0, 2.0, 1.0) LIMIT ?",
          query,
          limit,
        )
        .map((row) => String(row.id));
    },
    searchAtoms(text, limit) {
      const query = ftsQuery(text);
      if (query === null) return [];
      return db
        .all(
          "SELECT id, bm25(atom_fts) AS score FROM atom_fts WHERE atom_fts MATCH ? ORDER BY score LIMIT ?",
          query,
          limit,
        )
        .map((row) => ({ id: String(row.id), score: Number(row.score) }));
    },
    vectors(hashes, model) {
      const out = new Map<string, Float32Array>();
      for (const hash of hashes) {
        const row = db.get("SELECT vec FROM vectors WHERE hash = ? AND model = ?", hash, model);
        if (row) out.set(hash, fromBlob(row.vec));
      }
      return out;
    },
    putVectors(entries, model) {
      db.transaction(() => {
        for (const { hash, vector } of entries) {
          db.run(
            "INSERT OR REPLACE INTO vectors (hash, model, vec) VALUES (?, ?, ?)",
            hash,
            model,
            toBlob(vector),
          );
        }
      });
    },
    close: () => db.close(),
  };
}
