// Mole.sql, Mina Funda: o editor com cores e número de linha. Quem recebe o texto é uma <textarea> comum
// (teclado, leitor de tela, desfazer e corretor do celular funcionam como sempre); atrás dela, uma cópia pintada, que ninguém lê em voz alta.
// A textarea cresce com o texto e quem rola é a moldura: assim as duas camadas nunca saem do lugar uma da outra.
import { h } from '../jogo/ui.js';
import { linhasPintadas } from './realce.js';

export function montarEditor(campo) {
  const copia = h('div', { class: 'editor-copia', 'aria-hidden': 'true' });
  const quadro = h('div', { class: 'editor-quadro' }, h('div', { class: 'editor-papel' }, copia, campo));
  const pintar = () => { copia.replaceChildren(...linhasPintadas(campo.value)); };
  campo.addEventListener('input', pintar);
  campo.classList.add('com-cores');
  pintar();
  return quadro;
}
