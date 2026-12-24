'use strict';

// Ein Artifact nimmt pro Upload höchstens 256 Dateien, die App hat rund 2.400 Aufnahmen.
// tools/build-artifact.py legt sie deshalb in Pakete; CLIP_INDEX sagt, wo jede liegt.
const clipPacks = new Map();

function fetchPack(pack) {
  if (!clipPacks.has(pack)) {
    const loading = fetch(`audio/${pack}`).then(res => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.arrayBuffer();
    });
    loading.catch(() => clipPacks.delete(pack));
    clipPacks.set(pack, loading);
  }
  return clipPacks.get(pack);
}

async function fetchClip(file) {
  const [pack, start, length] = CLIP_INDEX[file];
  const bytes = await fetchPack(pack);
  return new Response(bytes.slice(start, start + length));
}
