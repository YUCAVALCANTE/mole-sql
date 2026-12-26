// Mole.sql, Mina Funda: o que querem dizer, em inglês, os nomes de tabelas e colunas do nível avançado.
// Os dados são os mesmos nos dois idiomas; quem lê em inglês vê o sentido ao lado de cada nome.
// O teste testes/mina.test.mjs cobra uma entrada para toda tabela e toda coluna dos exercícios.
export const SENTIDO = {
  // tabelas, views e valores que só aparecem nos pedidos
  aberto: 'open', acumulado: 'running total', centavos: 'cents', data: 'date', escritorio: 'office', estanho: 'tin', itens: 'items', limite: 'limit', manhã: 'morning', metros_percorridos: 'metres walked', motivo: 'reason', noite: 'night', ordem: 'order', pessoa: 'person', pessoas: 'people', profundidade: 'depth', quantidade: 'quantity', ramais: 'phone extensions',
  sala: 'room', tarde: 'afternoon', totais: 'totals', toupeira: 'mole', trecho: 'fragment', v_itens: 'items view', v_painel: 'dashboard view', v_pessoas: 'people view', v_rejeitadas: 'rejected lines view', v_vendas: 'sales view', variacao: 'change', vendas: 'sales',
  acao: 'action', acesas: 'lit lanterns', acima: 'room above', alergia: 'allergy', aprovada: 'approved', ate: 'until', atingiram: 'reached the target', bilhetes: 'tickets', caderno: 'notebook', capacete: 'helmet', carga_id: 'load id', cargas: 'loads', chefe: 'chief', chefias: 'chief posts',
  cofres: 'safes', compras: 'purchases', concessoes: 'grants', cordas: 'ropes', de: 'from', dentro_de: 'member of', descida_id: 'descent id', descidas: 'descents', descidas_antigas: 'old descents', dia: 'day', email: 'email', entrou: 'joined on', equipe: 'team', equipes: 'teams', estoque: 'stock',
  ferramenta: 'tool', fichas: 'cards', fim: 'end', fornecedor_id: 'supplier id', fornecedores: 'suppliers', galeria: 'gallery', galeria_id: 'gallery id', galerias: 'galleries', gas: 'gas', gasto: 'spent', gastos: 'expenses', gramas: 'grams', hora: 'hour', id: 'id', inicio: 'start', item: 'item', kg: 'kg',
  lanterna: 'lantern', leituras: 'readings', linha: 'line', livres: 'free places', livro: 'ledger', medicoes: 'measurements', membros: 'members', mes: 'month', meta: 'target', metas: 'targets', metros: 'metres', mineiro: 'miner', mineiro_id: 'miner id', mineiros: 'miners', minerio: 'ore', momento: 'moment',
  nome: 'name', nota: 'note', papeis: 'roles', papel: 'role', para: 'to', para_que: 'what for', passagens: 'passes', pedido: 'requested access', pedidos: 'orders', peso: 'weight', preco: 'price', producao: 'output', publico: 'public', qtd: 'quantity', ramais_recepcao: 'front desk extensions', ramal: 'phone extension',
  registro: 'registration', reservas: 'bookings', resumo_galerias: 'gallery summary', saiu_em: 'left on', salario: 'salary', salas: 'rooms', saldo: 'balance', senha: 'password', sensor: 'sensor', setor: 'sector', situacao: 'status', tabela: 'table', telefone: 'phone', texto: 'text', total: 'total', tuneis: 'tunnels',
  turno: 'shift', usos: 'uses', valor: 'amount', versao: 'version', vistorias: 'inspections',
};
const muda = n => SENTIDO[n] && SENTIDO[n] !== n.replace(/_/g, ' ');
export const sentido = nome => muda(nome) ? SENTIDO[nome] : null;
// as palavras em português citadas num pedido, na ordem em que aparecem
export const citadas = texto => [...new Set([...String(texto).matchAll(/`([^`]+)`/g)].flatMap(m => m[1].match(/[a-zà-ÿ_]+/g) || []))].filter(muda);
