export type Oncelik = "yuksek"|"orta"|"dusuk";
export type GorevFiltresi ="hepsi"|"aktif"|"tamamlanan";

export interface GorevSatiri{
  id: number;
  title: string;
  completed: boolean;
  oncelik: Oncelik;
  son_tarih: string | null;
  aciklama: string | null;
  created_at: string;
  completed_at: string | null;
}

export interface Gorev {
  id: number;
  title: string;
  completed: boolean;
  oncelik: Oncelik;
  sonTarih: string | null;
  aciklama: string | null;
  created_at: string;
  completed_at: string | null;
}
