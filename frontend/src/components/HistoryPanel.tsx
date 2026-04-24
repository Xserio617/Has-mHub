import type { AksiyonKarari, AksiyonKaydi } from "../types/hasim";

type HistoryPanelProps = {
  kayitlar: AksiyonKaydi[];
  loading: boolean;
  kararFiltresi: AksiyonKarari | "";
  onKararFiltresiChange: (value: AksiyonKarari | "") => void;
  sayfa: number;
  onOncekiSayfa: () => void;
  onSonrakiSayfa: () => void;
  oncekiDisabled: boolean;
  sonrakiDisabled: boolean;
};

export default function HistoryPanel({
  kayitlar,
  loading,
  kararFiltresi,
  onKararFiltresiChange,
  sayfa,
  onOncekiSayfa,
  onSonrakiSayfa,
  oncekiDisabled,
  sonrakiDisabled,
}: HistoryPanelProps) {
  if (loading) {
    return <p className="text-zinc-300">Gecmis yukleniyor...</p>;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => onKararFiltresiChange("")}
          className={`rounded-lg px-3 py-2 text-xs font-bold transition ${
            kararFiltresi === "" ? "bg-blood text-white" : "bg-zinc-800 text-zinc-300"
          }`}
        >
          Hepsi
        </button>
        <button
          type="button"
          onClick={() => onKararFiltresiChange("dov")}
          className={`rounded-lg px-3 py-2 text-xs font-bold transition ${
            kararFiltresi === "dov" ? "bg-blood text-white" : "bg-zinc-800 text-zinc-300"
          }`}
        >
          Sadece Dovulenler
        </button>
        <button
          type="button"
          onClick={() => onKararFiltresiChange("bagisla")}
          className={`rounded-lg px-3 py-2 text-xs font-bold transition ${
            kararFiltresi === "bagisla" ? "bg-blood text-white" : "bg-zinc-800 text-zinc-300"
          }`}
        >
          Sadece Bagislananlar
        </button>
      </div>

      {kayitlar.length === 0 ? (
        <div className="rounded-2xl border border-zinc-700/70 bg-black/50 p-8 text-center text-zinc-300">
          Henuz aksiyon gecmisi yok.
        </div>
      ) : (
        <ul className="space-y-3">
          {kayitlar.map((kayit) => (
            <li
              key={kayit.id}
              className="rounded-xl border border-zinc-700 bg-zinc-900/70 px-4 py-3 text-sm text-zinc-100"
            >
              <p className="font-bold text-white">
                {kayit.hasim?.isim ?? `Hasim #${kayit.hasimId}`} - {kayit.karar === "dov" ? "DOVULDU" : "BAGISLANDI"}
              </p>
              <p className="mt-1 text-xs text-zinc-400">
                {new Date(kayit.kayitTarihi).toLocaleString("tr-TR")}
              </p>
            </li>
          ))}
        </ul>
      )}

      <div className="flex items-center justify-between gap-3 border-t border-zinc-700/70 pt-3">
        <button
          type="button"
          onClick={onOncekiSayfa}
          disabled={oncekiDisabled}
          className="rounded-lg bg-zinc-800 px-3 py-2 text-xs font-bold text-zinc-200 transition disabled:cursor-not-allowed disabled:opacity-40"
        >
          Onceki Sayfa
        </button>
        <p className="text-xs text-zinc-400">Sayfa {sayfa}</p>
        <button
          type="button"
          onClick={onSonrakiSayfa}
          disabled={sonrakiDisabled}
          className="rounded-lg bg-zinc-800 px-3 py-2 text-xs font-bold text-zinc-200 transition disabled:cursor-not-allowed disabled:opacity-40"
        >
          Sonraki Sayfa
        </button>
      </div>
    </div>
  );
}
