import { AnimatePresence, motion, PanInfo } from "framer-motion";
import { useMemo, useState } from "react";
import type { AksiyonKarari, Hasim } from "../types/hasim";

type SwipeDeckProps = {
  hasimlar: Hasim[];
  onAction: (hasim: Hasim, karar: AksiyonKarari) => void;
};

const SWIPE_LIMIT = 120;

export default function SwipeDeck({ hasimlar, onAction }: SwipeDeckProps) {
  const [removedIds, setRemovedIds] = useState<number[]>([]);

  const aktifHasimlar = useMemo(
    () => hasimlar.filter((h) => !removedIds.includes(h.id)),
    [hasimlar, removedIds],
  );

  const topCard = aktifHasimlar[0];

  function kararUygula(hasim: Hasim, karar: AksiyonKarari) {
    setRemovedIds((prev) => [...prev, hasim.id]);
    onAction(hasim, karar);
  }

  function dragBitis(hasim: Hasim, _event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) {
    if (info.offset.x > SWIPE_LIMIT) {
      kararUygula(hasim, "dov");
      return;
    }

    if (info.offset.x < -SWIPE_LIMIT) {
      kararUygula(hasim, "bagisla");
    }
  }

  if (!topCard) {
    return (
      <div className="rounded-2xl border border-zinc-700/70 bg-black/50 p-8 text-center text-zinc-300">
        Kaydiracak hasim kalmadi. Yeni hedefler ekle.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="relative h-[460px] w-full">
        <AnimatePresence>
          {aktifHasimlar.slice(0, 3).reverse().map((hasim, index) => {
            const isTop = hasim.id === topCard.id;
            return (
              <motion.div
                key={hasim.id}
                className="absolute inset-0 rounded-3xl border border-red-600/45 bg-zinc-900/80 shadow-card"
                style={{
                  zIndex: index + 1,
                  transform: `scale(${1 - index * 0.03}) translateY(${index * 8}px)`,
                }}
                drag={isTop ? "x" : false}
                dragElastic={0.95}
                dragConstraints={{ left: 0, right: 0 }}
                onDragEnd={
                  isTop
                    ? (event, info) => dragBitis(hasim, event, info)
                    : undefined
                }
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.88 }}
                transition={{ duration: 0.22 }}
              >
                <img
                  src={hasim.gorsel}
                  alt={hasim.isim}
                  className="h-64 w-full rounded-t-3xl object-cover"
                />
                <div className="space-y-3 p-5">
                  <div>
                    <h3 className="text-2xl font-extrabold tracking-wide text-white">
                      {hasim.isim}, {hasim.yas}
                    </h3>
                    <p className="text-sm font-semibold uppercase text-red-300">{hasim.yetenek}</p>
                  </div>
                  <p className="line-clamp-3 text-sm text-zinc-200">{hasim.aciklama}</p>
                  <p className="text-xs text-zinc-400">
                    {hasim.konum} • {hasim.uzaklik}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button
          className="rounded-xl border border-zinc-500 px-4 py-3 font-bold tracking-wide text-zinc-100 transition hover:bg-zinc-800"
          onClick={() => kararUygula(topCard, "bagisla")}
          type="button"
        >
          ONU BAGISLA
        </button>
        <button
          className="rounded-xl bg-blood px-4 py-3 font-bold tracking-wide text-white transition hover:bg-red-700"
          onClick={() => kararUygula(topCard, "dov")}
          type="button"
        >
          ONU DOV
        </button>
      </div>
    </div>
  );
}
