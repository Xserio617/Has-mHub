import { FormEvent, useState } from "react";

type AuthScreenProps = {
  loading: boolean;
  onLogin: (username: string) => Promise<void>;
};

export default function AuthScreen({ loading, onLogin }: AuthScreenProps) {
  const [username, setUsername] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    const trimmed = username.trim();
    if (!trimmed) {
      setError("Kullanici adi gerekli.");
      return;
    }

    try {
      await onLogin(trimmed);
    } catch {
      setError("Giris sirasinda hata olustu.");
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-arena px-4 py-10 text-zinc-100">
      <section className="w-full max-w-md rounded-3xl border border-red-900/50 bg-zinc-950/80 p-8 shadow-card">
        <p className="text-xs uppercase tracking-[0.35em] text-red-300">Hasim Dover</p>
        <h1 className="mt-2 text-4xl font-black tracking-tight text-white">ARENAYA GIRIS</h1>
        <p className="mt-2 text-sm text-zinc-300">Sadece kullanici adi ile hizli giris yap.</p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <input
            className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-3 text-zinc-100 placeholder:text-zinc-500"
            placeholder="Kullanici Adi"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            disabled={loading}
            required
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-blood px-4 py-3 font-extrabold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Giriliyor..." : "Arenaya Dal"}
          </button>
        </form>

        {error ? <p className="mt-4 text-sm text-red-300">{error}</p> : null}
      </section>
    </main>
  );
}
