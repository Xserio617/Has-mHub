export type Hasim = {
  id: number;
  isim: string;
  yas: number;
  yetenek: string;
  konum: string;
  uzaklik: string;
  aciklama: string;
  gorsel: string;
  olusturmaAt?: string;
};

export type YeniHasimPayload = Omit<Hasim, "id" | "olusturmaAt">;

export type AksiyonKarari = "dov" | "bagisla";

export type AksiyonKaydi = {
  id: number;
  hasimId: number;
  karar: AksiyonKarari;
  kayitTarihi: string;
  hasim: Hasim;
};
