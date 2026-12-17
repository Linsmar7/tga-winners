import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  getEditionPresetForYear,
  listAvailableEditionPresetYears,
} from '../server/services/editionPresetService.js';
import { getPresetAnnouncementsForYear } from '../server/services/announcementPresetService.js';
import { ANNOUNCEMENT_TYPES } from '../server/lib/mappers.js';

describe('Integridade dos Presets Históricos TGA', () => {
  const availableYears = listAvailableEditionPresetYears();

  it('inclui todos os anos dos Lotes 1 e 2 (2018–2025)', () => {
    for (const year of [2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025]) {
      assert.ok(
        availableYears.includes(year),
        `Preset server/presets/editions/tga-${year}.json deveria existir`
      );
    }
  });

  it('valida categorias, indicados, vencedores únicos e datas em todos os presets de edição', () => {
    for (const year of availableYears) {
      const preset = getEditionPresetForYear(year);
      assert.ok(preset, `Falha ao ler preset de edição ${year}`);
      assert.equal(preset.schema, 'tga-winners-edition-preset/v1');
      assert.equal(preset.year, year);
      assert.ok(
        preset.event_date && !Number.isNaN(new Date(preset.event_date).getTime()),
        `TGA ${year} precisa de event_date ISO válido`
      );
      assert.ok(
        Array.isArray(preset.categories) && preset.categories.length >= 20,
        `TGA ${year} deveria ter ao menos 20 categorias`
      );

      const seenCategories = new Set();
      let hasGoty = false;

      for (const cat of preset.categories) {
        const catName = String(cat.name || '').trim();
        assert.ok(catName.length > 0, `Categoria sem nome no TGA ${year}`);

        const catKey = catName.toLowerCase();
        assert.equal(
          seenCategories.has(catKey),
          false,
          `Categoria duplicada "${catName}" no TGA ${year}`
        );
        seenCategories.add(catKey);

        if (catKey === 'game of the year') {
          hasGoty = true;
          assert.equal(cat.points_weight, 10, `GOTY do TGA ${year} deve ter points_weight = 10`);
        }

        assert.ok(
          Array.isArray(cat.nominees) && cat.nominees.length >= 3,
          `Categoria "${catName}" (${year}) deveria ter ao menos 3 indicados`
        );

        const seenNominees = new Set();
        const winners = [];

        for (const nom of cat.nominees) {
          const nomName = String(nom.name || '').trim();
          assert.ok(nomName.length > 0, `Indicado sem nome em "${catName}" (${year})`);
          const nomKey = nomName.toLowerCase();
          assert.equal(
            seenNominees.has(nomKey),
            false,
            `Indicado duplicado "${nomName}" em "${catName}" (${year})`
          );
          seenNominees.add(nomKey);

          if (nom.image_url) {
            assert.match(
              nom.image_url,
              /^https:\/\//,
              `image_url inválida para "${nomName}" (${year})`
            );
          }

          if (nom.is_winner) winners.push(nom);
        }

        assert.ok(
          winners.length >= 1,
          `Categoria "${catName}" (${year}) precisa ter pelo menos 1 vencedor oficial`
        );
      }

      assert.equal(hasGoty, true, `TGA ${year} precisa conter a categoria "Game of the Year"`);
    }
  });

  it('valida catálogo de anúncios correspondente para todos os anos históricos', () => {
    for (const year of availableYears) {
      const preset = getPresetAnnouncementsForYear(year);
      assert.ok(preset, `Preset de anúncios tga-${year}-announcements.json deveria existir`);
      assert.ok(
        Array.isArray(preset.announcements) && preset.announcements.length >= 15,
        `TGA ${year} deveria ter ao menos 15 anúncios históricos`
      );

      const seenTitles = new Set();
      let highlights = 0;

      for (const ann of preset.announcements) {
        const title = String(ann.title || '').trim();
        assert.ok(title.length > 0, `Anúncio sem título no TGA ${year}`);

        const key = title.toLowerCase();
        assert.equal(seenTitles.has(key), false, `Anúncio duplicado "${title}" no TGA ${year}`);
        seenTitles.add(key);

        assert.ok(
          ANNOUNCEMENT_TYPES.includes(ann.announcement_type),
          `announcement_type inválido "${ann.announcement_type}" em "${title}" (${year})`
        );
        assert.ok(
          typeof ann.description === 'string' && ann.description.trim().length >= 10,
          `Descrição vazia ou curta demais em "${title}" (${year})`
        );
        if (ann.is_highlight) highlights += 1;
      }

      assert.ok(highlights >= 5, `TGA ${year} deveria ter ao menos 5 anúncios em destaque`);
    }
  });
});
