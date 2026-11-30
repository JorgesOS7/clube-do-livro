import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

export const fmtDateTime = (iso: string) => format(new Date(iso), "EEE, d 'de' MMM 'às' HH:mm", { locale: ptBR });
export const fmtDate = (iso: string) => format(new Date(iso), "d 'de' MMM yyyy", { locale: ptBR });
export const fmtMonth = (iso: string) => format(new Date(iso + "T12:00:00"), "MMMM 'de' yyyy", { locale: ptBR });
export const toInputDateTime = (d: Date) => format(d, "yyyy-MM-dd'T'HH:mm");
