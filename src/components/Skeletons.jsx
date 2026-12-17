import React from 'react';

export function HomeSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Carregando categorias do bolão"
      className="animate-pulse space-y-5"
    >
      <div className="rounded-xl border border-line bg-stage p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2.5">
            <div className="h-8 w-44 rounded-lg bg-panel" />
            <div className="h-4 w-72 rounded-md bg-panel/80" />
          </div>
          <div className="h-9 w-52 rounded-lg bg-panel" />
        </div>
        <div className="mt-4 h-2 w-full rounded-full bg-panel" />
      </div>

      {[1, 2, 3].map((idx) => (
        <div key={idx} className="overflow-hidden rounded-xl border border-line bg-stage">
          <div className="flex items-center justify-between border-b border-line bg-panel/40 px-5 py-3.5">
            <div className="flex items-center gap-2.5">
              <div className="h-6 w-8 rounded-md bg-panel" />
              <div className="h-5 w-52 rounded-md bg-panel" />
            </div>
            <div className="h-5 w-20 rounded-md bg-panel" />
          </div>
          <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2">
            {[1, 2, 3, 4].map((c) => (
              <div
                key={c}
                className="space-y-3 rounded-lg border border-line/70 bg-obsidian/60 p-3"
              >
                <div className="flex items-center gap-3">
                  <div className="h-[62px] w-[92px] shrink-0 rounded-lg bg-panel sm:h-[66px] sm:w-[98px]" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-3/4 rounded bg-panel" />
                    <div className="h-3 w-1/2 rounded bg-panel/70" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="h-9 rounded-lg bg-panel/80" />
                  <div className="h-9 rounded-lg bg-panel/80" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function RankingSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Carregando ranking"
      className="animate-pulse space-y-6"
    >
      <div className="rounded-xl border border-line bg-stage p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-2">
            <div className="h-8 w-52 rounded-lg bg-panel" />
            <div className="h-3.5 w-44 rounded bg-panel/70" />
          </div>
          <div className="flex gap-2">
            <div className="h-9 w-28 rounded-lg bg-panel" />
            <div className="h-9 w-28 rounded-lg bg-panel" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-28 rounded-xl border border-line bg-stage p-4" />
        ))}
      </div>

      <div className="overflow-hidden rounded-xl border border-line bg-stage">
        <div className="border-b border-line bg-panel/40 px-5 py-3.5">
          <div className="h-4 w-44 rounded bg-panel" />
        </div>
        <div className="divide-y divide-line/70">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="flex items-center justify-between px-5 py-3.5">
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 rounded-lg bg-panel" />
                <div className="space-y-1.5">
                  <div className="h-4 w-36 rounded bg-panel" />
                  <div className="h-3 w-28 rounded bg-panel/70" />
                </div>
              </div>
              <div className="h-8 w-20 rounded-lg bg-panel" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AnnouncementsSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Carregando anúncios"
      className="animate-pulse space-y-6"
    >
      <div className="overflow-hidden rounded-xl border border-line bg-stage">
        <div className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div className="space-y-2">
            <div className="h-8 w-56 rounded-lg bg-panel" />
            <div className="h-3.5 w-80 rounded bg-panel/75" />
          </div>
          <div className="flex gap-2">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-14 w-[74px] rounded-lg bg-panel" />
            ))}
          </div>
        </div>
        <div className="border-t border-line bg-panel/35 px-5 py-3.5">
          <div className="flex flex-wrap gap-2">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-8 w-28 rounded-lg bg-panel" />
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="overflow-hidden rounded-xl border border-line bg-stage p-4">
            <div className="flex gap-3.5">
              <div className="h-[66px] w-[124px] shrink-0 rounded-lg bg-panel" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-24 rounded bg-panel" />
                <div className="h-5 w-3/4 rounded bg-panel" />
                <div className="h-3 w-1/2 rounded bg-panel/70" />
              </div>
            </div>
            <div className="mt-3 space-y-1.5">
              <div className="h-3 w-full rounded bg-panel/70" />
              <div className="h-3 w-4/5 rounded bg-panel/70" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ArchiveSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Carregando arquivo histórico"
      className="animate-pulse space-y-6"
    >
      <div className="overflow-hidden rounded-xl border border-line bg-stage">
        <div className="border-b border-line bg-panel/40 px-5 py-3">
          <div className="h-5 w-52 rounded bg-panel" />
        </div>
        <div className="flex gap-2.5 overflow-hidden p-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="h-[178px] w-[192px] shrink-0 rounded-lg border border-line bg-obsidian/70"
            />
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-line bg-stage p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="h-8 w-44 rounded-lg bg-panel" />
            <div className="h-3.5 w-64 rounded bg-panel/70" />
          </div>
          <div className="h-10 w-44 rounded-lg bg-panel" />
        </div>
      </div>

      {[1, 2].map((idx) => (
        <div key={idx} className="overflow-hidden rounded-xl border border-line bg-stage">
          <div className="flex items-center justify-between border-b border-line bg-panel/40 px-5 py-3">
            <div className="flex items-center gap-2.5">
              <div className="h-7 w-8 rounded-md bg-panel" />
              <div className="h-5 w-48 rounded-md bg-panel" />
            </div>
            <div className="h-6 w-32 rounded-md bg-panel" />
          </div>
          <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2">
            {[1, 2, 3, 4].map((c) => (
              <div
                key={c}
                className="flex items-start gap-3 rounded-lg border border-line/70 bg-obsidian/60 p-3"
              >
                <div className="h-[60px] w-[92px] shrink-0 rounded-lg bg-panel" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-3/4 rounded bg-panel" />
                  <div className="h-3 w-1/2 rounded bg-panel/70" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
