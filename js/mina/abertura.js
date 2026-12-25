// Mole.sql, Mina Funda: o que está aberto e quanto já foi feito. Uma galeria abre quando a câmara do mesmo assunto termina;
// quem concluiu o curso tem todas, e quem pulou câmaras no "Já sei um pouco" tem as delas. Aqui nada tranca o curso.
import * as E from '../jogo/estado.js';
import { mundoFeito } from '../jogo/jornada.js';
import { AVANCADAS } from '../../conteudo/avancado/indice.js';

const comecou = r => !!r && (r.aula || r.concluida || Object.keys(r.etapas || {}).length > 0);
export const feitaMina = a => !!E.estado().avancado?.[a.id]?.concluida;
export function abertaMina(C, a) {
  const st = E.estado();
  if (comecou(st.avancado?.[a.id]) || a.mundo <= (st.liberado || 0)) return true;
  if (C.ordem.every(id => st.missoes[id]?.concluida)) return true;
  return mundoFeito(C, C.mundos.find(m => m.numero === a.mundo));
}
export function resumoMina(C) {
  const abertas = AVANCADAS.filter(a => abertaMina(C, a)), st = E.estado();
  const andamento = AVANCADAS.find(a => a.id === st.ultimaMina && !feitaMina(a) && comecou(st.avancado?.[a.id]));
  return { total: AVANCADAS.length, abertas: abertas.length, feitas: AVANCADAS.filter(feitaMina).length, proxima: andamento || abertas.find(a => !feitaMina(a)) || null };
}
// Quantos exercícios desta missão já foram resolvidos
export const resolvidos = id => Object.keys(E.estado().avancado?.[id]?.etapas || {}).length;
