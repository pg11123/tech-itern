
import { useCallback, useEffect, useState } from "react";

const API_URL = "/api/scores";

export default function Leaderboard() {
  const [scores, setScores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchScores = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(API_URL);

      if (!response.ok) {
        throw new Error("Failed to load leaderboard.");
      }

      const data = await response.json();

      setScores(
        [...data].sort((a, b) => b.score - a.score)
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchScores();
  }, [fetchScores]);

  const getPositionStyle = (position) => {
    switch (position) {
      case 1:
        return "bg-amber-500 text-black shadow-lg shadow-amber-500/20";
      case 2:
        return "bg-stone-300 text-black";
      case 3:
        return "bg-orange-800 text-white";
      default:
        return "bg-white/5 text-stone-500";
    }
  };

  return (
    <main className="page">
      <section className="panel !max-w-xl">

        {/* HEADER */}
        <header className="panel-header">
          <p className="eyebrow">
            ANGRY BIRDS // COMPETITIVE
          </p>

          <h1 className="heading-display text-4xl sm:text-5xl">
            LEADER<span className="text-accent">BOARD</span>
          </h1>

          <p className="mt-4 text-xs tracking-[0.25em] text-stone-500 uppercase">
            Prove your worth. Claim your place.
          </p>
        </header>

        {/* TOP BAR */}
        <div className="mb-5 flex items-center justify-between border-b border-white/10 pb-4">
          <div>
            <p className="text-[10px] uppercase tracking-[0.25em] text-stone-500">
              Total competitors
            </p>

            <p className="mt-1 text-2xl font-black text-white">
              {scores.length.toString().padStart(2, "0")}
            </p>
          </div>

          <button
            onClick={fetchScores}
            disabled={loading}
            className="group flex items-center gap-2 border border-white/10 px-4 py-2 text-[10px] font-bold tracking-[0.2em] text-stone-400 transition-all hover:border-amber-500/50 hover:text-amber-500 disabled:opacity-40"
          >
            <span className={loading ? "animate-spin" : ""}>
              ↻
            </span>
            REFRESH
          </button>
        </div>

        {/* LOADING */}
        {loading && (
          <div className="space-y-3">
            {[1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className="h-[68px] animate-pulse border border-white/5 bg-white/[0.03]"
              />
            ))}
            <p className="py-3 text-center text-[10px] tracking-[0.3em] text-stone-600">
              LOADING LEADERBOARD...
            </p>
          </div>
        )}

        {/* ERROR */}
        {!loading && error && (
          <div className="border border-red-500/30 bg-red-500/5 p-6 text-center">
            <p className="text-sm font-bold tracking-widest text-red-500">
              CONNECTION ERROR
            </p>

            <p className="mt-2 text-xs text-stone-500">
              {error}
            </p>

            <button
              onClick={fetchScores}
              className="mt-5 text-xs font-bold tracking-widest text-amber-500 hover:text-amber-400"
            >
              TRY AGAIN
            </button>
          </div>
        )}

        {/* EMPTY */}
        {!loading && !error && scores.length === 0 && (
          <div className="border border-white/5 bg-white/[0.02] py-12 text-center">
            <div className="mb-4 text-4xl text-stone-700">
              ⚔
            </div>

            <p className="text-sm font-bold tracking-widest text-stone-400">
              NO COMPETITORS YET
            </p>

            <p className="mt-2 text-xs text-stone-600">
              Be the first to enter the leaderboard.
            </p>
          </div>
        )}

        {/* LEADERBOARD */}
        {!loading && !error && scores.length > 0 && (
          <div className="space-y-2">
            {scores.map((player, index) => {
              const position = index + 1;

              return (
                <article
                  key={player.id ?? position}
                  className={`
                    group relative flex items-center gap-4
                    overflow-hidden border p-3 sm:p-4
                    transition-all duration-200
                    hover:translate-x-1
                    ${
                      position === 1
                        ? "border-amber-500/30 bg-amber-500/[0.06] hover:border-amber-500/60"
                        : "border-white/5 bg-white/[0.02] hover:border-white/15 hover:bg-white/[0.05]"
                    }
                  `}
                >
                  {/* POSITION */}
                  <div
                    className={`
                      flex h-10 w-10 shrink-0 items-center justify-center
                      text-sm font-black transition-transform
                      group-hover:scale-105
                      ${getPositionStyle(position)}
                    `}
                  >
                    {position.toString().padStart(2, "0")}
                  </div>

                  {/* PLAYER INFO */}
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-sm font-bold tracking-wide text-stone-100">
                      {player.username}
                    </h3>

                    <p className="mt-1 text-[9px] uppercase tracking-[0.2em] text-stone-600">
                      {position === 1
                        ? "TOP RANKED PLAYER"
                        : position <= 3
                        ? "ELITE COMPETITOR"
                        : "COMPETITOR"}
                    </p>
                  </div>

                  {/* SCORE */}
                  <div className="shrink-0 text-right">
                    <p className={`text-lg font-black tabular-nums ${
                      position === 1
                        ? "text-amber-500"
                        : "text-stone-200"
                    }`}>
                      {Number(player.score).toLocaleString("pl-PL")}
                    </p>

                    <p className="text-[9px] tracking-[0.2em] text-stone-600">
                      POINTS
                    </p>
                  </div>

                  {/* FIRST PLACE INDICATOR */}
                  {position === 1 && (
                    <div className="absolute right-0 top-0 h-full w-[3px] bg-amber-500" />
                  )}
                </article>
              );
            })}
          </div>
        )}

        {/* FOOTER */}
        <footer className="panel-footer border-t border-white/10 pt-5">
          <div className="flex items-center justify-between">
            <span className="tracking-[0.2em]">
              ANGRY BIRD
            </span>

            <span className="flex items-center gap-2 tracking-widest">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-green-500" />
              SYSTEM ONLINE
            </span>
          </div>
        </footer>

      </section>
    </main>
  );
}
