import React, { useState } from 'react';
import { Award, Heart, Trophy } from 'lucide-react';
import NomineeImage from './NomineeImage';
import SearchInput from './ui/SearchInput';

export default function ConsensusView({ consensus = [] }) {
  const [search, setSearch] = useState('');
  const [metric, setMetric] = useState('both'); // 'both' | 'will' | 'want'

  const query = search.trim().toLowerCase();
  const filtered = consensus.filter((cat) => {
    if (!query) return true;
    return (
      cat.category_name.toLowerCase().includes(query) ||
      cat.nominees.some((n) => n.name.toLowerCase().includes(query))
    );
  });

  if (consensus.length === 0) {
    return (
      <div className="surface-stage rounded-xl p-10 text-center text-sm text-ink-muted">
        Nenhuma categoria disponível para consenso.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="surface-stage flex flex-wrap items-center justify-between gap-2.5 rounded-xl p-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Filtrar categoria ou jogo..."
          className="min-w-[200px]"
        />

        <div className="flex items-center gap-1 rounded-lg border border-line bg-obsidian p-1">
          {[
            { id: 'both', label: 'Ambos' },
            { id: 'will', label: 'Vai Ganhar' },
            { id: 'want', label: 'Quero' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setMetric(opt.id)}
              className={`rounded-md px-3 py-1 text-xs font-bold transition ${
                metric === opt.id
                  ? 'bg-elevated text-ink ring-1 ring-line-strong'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        {filtered.map((cat) => {
          const sortedNominees = [...cat.nominees].sort(
            (a, b) =>
              (metric === 'want'
                ? b.want_win_count - a.want_win_count
                : b.will_win_count - a.will_win_count) || b.want_win_count - a.want_win_count
          );

          return (
            <section key={cat.category_id} className="surface-stage overflow-hidden rounded-xl">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-panel/55 px-4 py-3 sm:px-5">
                <h3 className="font-display text-lg font-bold uppercase tracking-wide text-ink">
                  {cat.category_name}
                </h3>
                <span className="tabular-score font-mono text-[11px] text-ink-muted">
                  {cat.total_will_votes} Vai Ganhar · {cat.total_want_votes} Quero
                </span>
              </div>

              <div className="divide-y divide-line/70">
                {sortedNominees.map((nom) => (
                  <div
                    key={nom.id}
                    className={`px-4 py-3 sm:px-5 ${nom.is_winner ? 'bg-gold-500/8' : ''}`}
                  >
                    <div className="flex items-center gap-3">
                      <NomineeImage
                        src={nom.image_url}
                        alt={nom.name}
                        className="h-11 w-16 rounded-md"
                        iconClassName="h-4 w-4"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-sm font-bold text-ink">{nom.name}</span>
                          {nom.is_winner && (
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-gold-500 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-obsidian">
                              <Award className="h-3 w-3" />
                              <span>Vencedor</span>
                            </span>
                          )}
                        </div>

                        <div className="mt-2 space-y-1.5">
                          {(metric === 'both' || metric === 'will') && (
                            <div className="flex items-center gap-2.5">
                              <Trophy className="h-3.5 w-3.5 shrink-0 text-gold-400" />
                              <div className="h-2 flex-1 overflow-hidden rounded-full bg-obsidian ring-1 ring-line">
                                <div
                                  className="h-full rounded-full bg-gold-500 transition-all duration-300"
                                  style={{ width: `${nom.will_win_pct}%` }}
                                />
                              </div>
                              <span className="tabular-score w-20 text-right font-mono text-[11px] font-bold text-gold-300">
                                {nom.will_win_pct}% ({nom.will_win_count})
                              </span>
                            </div>
                          )}

                          {(metric === 'both' || metric === 'want') && (
                            <div className="flex items-center gap-2.5">
                              <Heart className="h-3.5 w-3.5 shrink-0 text-crimson-400" />
                              <div className="h-2 flex-1 overflow-hidden rounded-full bg-obsidian ring-1 ring-line">
                                <div
                                  className="h-full rounded-full bg-crimson-500 transition-all duration-300"
                                  style={{ width: `${nom.want_win_pct}%` }}
                                />
                              </div>
                              <span className="tabular-score w-20 text-right font-mono text-[11px] font-bold text-crimson-300">
                                {nom.want_win_pct}% ({nom.want_win_count})
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
