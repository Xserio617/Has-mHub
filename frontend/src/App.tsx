import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from "react";
import AuthScreen from "./components/AuthScreen";
import HistoryPanel from "./components/HistoryPanel";
import SwipeDeck from "./components/SwipeDeck";
import {
  aksiyonKaydet,
  aksiyonlariGetir,
  cikisYap,
  girisVarMi,
  hasimEkle,
  hasimlariGetir,
  loginYap,
} from "./services/api";
import type { AksiyonKaydi, Hasim, YeniHasimPayload } from "./types/hasim";

type FormState = YeniHasimPayload;

const emptyForm: FormState = {
  isim: "",
  yas: 18,
  yetenek: "",
  konum: "",
  uzaklik: "",
  aciklama: "",
  gorsel: "",
};

export default function App() {
  const HISTORY_PAGE_SIZE = 10;

  const [hasimlar, setHasimlar] = useState<Hasim[]>([]);
  const [aksiyonlar, setAksiyonlar] = useState<AksiyonKaydi[]>([]);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [loading, setLoading] = useState(true);
  const [authLoading, setAuthLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [activeView, setActiveView] = useState<"arena" | "gecmis">("arena");
  const [kararFiltresi, setKararFiltresi] = useState<"" | "dov" | "bagisla">("");
  const [offset, setOffset] = useState(0);
  const [historyHasNext, setHistoryHasNext] = useState(false);
  const [authenticated, setAuthenticated] = useState(girisVarMi());

  useEffect(() => {
    if (!authenticated) {
      setLoading(false);
      return;
    }

    setLoading(true);
    hasimlariGetir()
      .then(setHasimlar)
      .catch(() => {
        if (!girisVarMi()) {
          setAuthenticated(false);
          return;
        }
        setMessage("Hasimlar yuklenemedi.");
      })
      .finally(() => setLoading(false));
  }, [authenticated]);

  const kalanHasim = useMemo(() => hasimlar.length, [hasimlar]);

  async function gecmisiYukle(nextOffset = offset, nextKarar = kararFiltresi) {
    setHistoryLoading(true);
    try {
      const kayitlar = await aksiyonlariGetir({
        limit: HISTORY_PAGE_SIZE,
        offset: nextOffset,
        karar: nextKarar,
      });
      setAksiyonlar(kayitlar);
      setHistoryHasNext(kayitlar.length === HISTORY_PAGE_SIZE);
    } catch {
      setMessage("Gecmis yuklenemedi.");
    } finally {
      setHistoryLoading(false);
    }
  }

  async function submitForm(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");

    try {
      const yeniKayit = await hasimEkle(form);
      setHasimlar((prev) => [yeniKayit, ...prev]);
      setForm(emptyForm);
      setMessage("Yeni hasim eklendi.");
    } catch {
      setMessage("Kayit sirasinda hata olustu.");
    }
  }

  async function gorselSec(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) {
      setForm((prev) => ({ ...prev, gorsel: "" }));
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result === "string") {
        setForm((prev) => ({ ...prev, gorsel: result }));
      }
    };
    reader.onerror = () => {
      setMessage("Gorsel okunamadi.");
    };
    reader.readAsDataURL(file);
  }

  async function aksiyonIsle(hasim: Hasim, karar: "dov" | "bagisla") {
    try {
      await aksiyonKaydet(hasim.id, karar);
      setHasimlar((prev) => prev.filter((h) => h.id !== hasim.id));
      if (activeView === "gecmis") {
        void gecmisiYukle();
      }
    } catch {
      setMessage("Aksiyon kaydedilemedi.");
    }
  }

  function arenaGoster() {
    setActiveView("arena");
  }

  function gecmisGoster() {
    setActiveView("gecmis");
    void gecmisiYukle();
  }

  function kararFiltresiDegistir(value: "" | "dov" | "bagisla") {
    setKararFiltresi(value);
    setOffset(0);
    void gecmisiYukle(0, value);
  }

  function oncekiSayfa() {
    if (offset === 0) {
      return;
    }

    const nextOffset = Math.max(0, offset - HISTORY_PAGE_SIZE);
    setOffset(nextOffset);
    void gecmisiYukle(nextOffset, kararFiltresi);
  }

  function sonrakiSayfa() {
    if (!historyHasNext) {
      return;
    }

    const nextOffset = offset + HISTORY_PAGE_SIZE;
    setOffset(nextOffset);
    void gecmisiYukle(nextOffset, kararFiltresi);
  }

  async function loginIsle(username: string) {
    setAuthLoading(true);
    try {
      await loginYap(username);
      setAuthenticated(true);
      setMessage("");
    } finally {
      setAuthLoading(false);
    }
  }

  function cikisIsle() {
    cikisYap();
    setAuthenticated(false);
    setHasimlar([]);
    setAksiyonlar([]);
    setOffset(0);
    setKararFiltresi("");
  }

  if (!authenticated) {
    return <AuthScreen loading={authLoading} onLogin={loginIsle} />;
  }

  return (
    <main className="min-h-screen bg-arena px-4 py-10 text-zinc-100">
      <div className="mx-auto grid w-full max-w-6xl gap-8 lg:grid-cols-2">
        <section className="rounded-3xl border border-zinc-700/60 bg-black/55 p-6 backdrop-blur">
          <div className="mb-4 flex gap-2">
            <button
              type="button"
              onClick={arenaGoster}
              className={`rounded-lg px-4 py-2 text-sm font-bold transition ${
                activeView === "arena" ? "bg-blood text-white" : "bg-zinc-800 text-zinc-300"
              }`}
            >
              Arena
            </button>
            <button
              type="button"
              onClick={gecmisGoster}
              className={`rounded-lg px-4 py-2 text-sm font-bold transition ${
                activeView === "gecmis" ? "bg-blood text-white" : "bg-zinc-800 text-zinc-300"
              }`}
            >
              Gecmis
            </button>
            <button
              type="button"
              onClick={cikisIsle}
              className="ml-auto rounded-lg bg-zinc-800 px-4 py-2 text-sm font-bold text-zinc-300 transition hover:bg-zinc-700"
            >
              Cikis
            </button>
          </div>

          <p className="text-xs uppercase tracking-[0.35em] text-red-300">Hasim Dover</p>
          <h1 className="mt-2 text-4xl font-black tracking-tight text-white">
            {activeView === "arena" ? "ARENA SECIM EKRANI" : "AKSIYON GECMISI"}
          </h1>
          <p className="mt-2 text-sm text-zinc-300">
            {activeView === "arena"
              ? "Saga kaydir: dov. Sola kaydir: bagisla."
              : "Kayitli dov/bagisla eylemlerini goruntule."}
          </p>

          <div className="mt-6">
            {activeView === "arena" ? loading ? (
              <p className="text-zinc-300">Kartlar yukleniyor...</p>
            ) : (
              <SwipeDeck hasimlar={hasimlar} onAction={aksiyonIsle} />
            ) : (
              <HistoryPanel
                kayitlar={aksiyonlar}
                loading={historyLoading}
                kararFiltresi={kararFiltresi}
                onKararFiltresiChange={kararFiltresiDegistir}
                sayfa={Math.floor(offset / HISTORY_PAGE_SIZE) + 1}
                onOncekiSayfa={oncekiSayfa}
                onSonrakiSayfa={sonrakiSayfa}
                oncekiDisabled={offset === 0 || historyLoading}
                sonrakiDisabled={!historyHasNext || historyLoading}
              />
            )}
          </div>

          <p className="mt-4 text-xs text-zinc-400">Aktif hedef sayisi: {kalanHasim}</p>
        </section>

        <section className="rounded-3xl border border-red-900/45 bg-zinc-950/80 p-6 shadow-card">
          <h2 className="text-2xl font-extrabold text-white">Yeni Hasim Ekle</h2>
          <p className="mt-1 text-sm text-zinc-400">Fotograf sec, otomatik Base64 olarak kaydedilir.</p>

          <form onSubmit={submitForm} className="mt-5 space-y-3">
            <input
              className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2"
              placeholder="Isim"
              value={form.isim}
              onChange={(e) => setForm((p) => ({ ...p, isim: e.target.value }))}
              required
            />
            <input
              className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2"
              type="number"
              min={18}
              max={99}
              placeholder="Yas"
              value={form.yas}
              onChange={(e) => setForm((p) => ({ ...p, yas: Number(e.target.value) }))}
              required
            />
            <input
              className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2"
              placeholder="Dovus Sanati / Yetenek"
              value={form.yetenek}
              onChange={(e) => setForm((p) => ({ ...p, yetenek: e.target.value }))}
              required
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2"
                placeholder="Konum"
                value={form.konum}
                onChange={(e) => setForm((p) => ({ ...p, konum: e.target.value }))}
                required
              />
              <input
                className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2"
                placeholder="Uzaklik (ornek 7 KM)"
                value={form.uzaklik}
                onChange={(e) => setForm((p) => ({ ...p, uzaklik: e.target.value }))}
                required
              />
            </div>
            <textarea
              className="h-24 w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2"
              placeholder="Aciklama"
              value={form.aciklama}
              onChange={(e) => setForm((p) => ({ ...p, aciklama: e.target.value }))}
              required
            />
            <input
              className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 file:mr-4 file:rounded-md file:border-0 file:bg-zinc-800 file:px-3 file:py-2 file:text-zinc-100"
              type="file"
              accept="image/*"
              onChange={gorselSec}
              required
            />
            {form.gorsel ? <p className="text-xs text-zinc-400">Gorsel hazir.</p> : null}

            <button
              className="w-full rounded-lg bg-blood px-4 py-3 font-extrabold text-white hover:bg-red-700"
              type="submit"
            >
              HASMI LISTEYE EKLE
            </button>
          </form>

          {message ? <p className="mt-3 text-sm text-red-300">{message}</p> : null}
        </section>
      </div>
    </main>
  );
}
