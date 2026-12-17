import fs from 'node:fs';
import path from 'node:path';
import { resolveNomineeMedia } from '../server/lib/nomineeLookup.js';

const BATCH_SIZE = 6;

function normalizeKey(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function loadNomineeImageMap(year) {
  const map = new Map();
  const candidates = [
    path.resolve(process.cwd(), `server/presets/editions/tga-${year}.json`),
    path.resolve(process.cwd(), `tga-${year}-import.json`),
  ];

  const editionsDir = path.resolve(process.cwd(), 'server/presets/editions');
  if (fs.existsSync(editionsDir)) {
    for (const file of fs.readdirSync(editionsDir).sort().reverse()) {
      if (file.endsWith('.json')) {
        const full = path.join(editionsDir, file);
        if (!candidates.includes(full)) candidates.push(full);
      }
    }
  }

  for (const candidatePath of candidates) {
    if (!fs.existsSync(candidatePath)) continue;
    try {
      const parsed = JSON.parse(fs.readFileSync(candidatePath, 'utf8'));
      for (const cat of parsed.categories || []) {
        for (const nom of cat.nominees || []) {
          const key = normalizeKey(nom?.name);
          if (key && nom?.image_url && !map.has(key)) {
            map.set(key, {
              image_url: nom.image_url,
              external_url: nom.external_url || null,
            });
          }
        }
      }
    } catch {
      // ignora arquivo inválido
    }
  }
  return map;
}

async function processInBatches(items, batchSize, worker) {
  const results = new Array(items.length);
  for (let i = 0; i < items.length; i += batchSize) {
    const slice = items.slice(i, i + batchSize);
    const batchResults = await Promise.all(slice.map((item, idx) => worker(item, i + idx)));
    for (let j = 0; j < batchResults.length; j++) {
      results[i + j] = batchResults[j];
    }
  }
  return results;
}

function buildFallbackQueries(item) {
  const queries = [];
  if (item.lookup_query) queries.push(item.lookup_query);
  const cleanTitle = String(item.title || '')
    .replace(/\s*\([^)]*\)/g, '')
    .replace(/\s+—\s+.*$/, '')
    .replace(/\s+x\s+.*$/i, '')
    .trim();
  if (cleanTitle && !queries.includes(cleanTitle)) queries.push(cleanTitle);
  const beforeColon = cleanTitle.split(':')[0]?.trim();
  if (beforeColon && beforeColon.length >= 4 && !queries.includes(beforeColon)) {
    queries.push(beforeColon);
  }
  return queries;
}

async function main() {
  const fileArg = process.argv[2] || 'server/presets/tga-2026-announcements.json';
  const filePath = path.resolve(process.cwd(), fileArg);
  const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  const year = Number(data.year) || 2026;
  const list = Array.isArray(data.announcements) ? data.announcements : [];

  const nomineeMap = loadNomineeImageMap(year);
  let foundImages = 0;

  console.log(`Enriquecendo ${list.length} anúncios do TGA ${year}...`);

  const enriched = await processInBatches(list, BATCH_SIZE, async (item, idx) => {
    const key = normalizeKey(item.title);
    const queryKey = normalizeKey(item.lookup_query || item.title);
    const existingFromNominees = nomineeMap.get(key) || nomineeMap.get(queryKey) || null;

    let imageUrl = item.image_url || existingFromNominees?.image_url || null;
    let sourceUrl = item.source_url || existingFromNominees?.external_url || null;

    if (!imageUrl || !sourceUrl) {
      const queries = buildFallbackQueries(item);
      for (const q of queries) {
        const resolved = await resolveNomineeMedia({
          name: q,
          steamQuery: q,
          image_url: imageUrl,
          external_url: sourceUrl,
        });
        imageUrl = imageUrl || resolved.image_url || null;
        sourceUrl = sourceUrl || resolved.external_url || null;
        if (imageUrl) break;
      }
    }

    if (imageUrl) foundImages += 1;

    const { lookup_query: _unused, ...rest } = item;
    console.log(
      `[${String(idx + 1).padStart(2, '0')}/${list.length}] ${item.title} -> ${imageUrl ? 'OK' : 'sem capa'}`
    );

    return {
      ...rest,
      image_url: imageUrl,
      source_url: sourceUrl,
      trailer_url: item.trailer_url || null,
      display_order: idx + 1,
    };
  });

  const output = {
    schema: data.schema || 'tga-winners-announcements/v1',
    year,
    source_name: data.source_name || `The Game Awards ${year}`,
    source_url: data.source_url || null,
    generated_at: new Date().toISOString(),
    announcements: enriched,
  };

  fs.writeFileSync(filePath, JSON.stringify(output, null, 2) + '\n', 'utf8');
  console.log(`\nConcluído! ${foundImages}/${list.length} capas encontradas e salvas em ${filePath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
