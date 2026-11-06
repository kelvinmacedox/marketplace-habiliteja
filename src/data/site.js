// Dados centrais do site. Tudo que estiver com [PREENCHER] precisa ser confirmado pela Dra. Fabiane Leal.
export const site = {
  nome: 'Dra. Fabiane Leal',
  titulo: 'Médica', // [PREENCHER] usar "Dermatologista" só se houver RQE na especialidade
  crm: '[CRM-XX 00000]',
  rqe: '[RQE 00000]', // [PREENCHER] remover se não houver
  cidade: '[PREENCHER: Cidade]',
  uf: '[UF]',
  endereco: '[PREENCHER: Rua, número, sala — Bairro]',
  cep: '[PREENCHER: CEP]',
  horarios: [
    { dias: 'Segunda a sexta', horas: '[PREENCHER: 08h às 18h]' },
    { dias: 'Sábado', horas: '[PREENCHER]' },
  ],
  whatsapp: '5500000000000', // [PREENCHER] só números, com 55 + DDD
  telefone: '[PREENCHER: (00) 0000-0000]',
  instagram: 'https://www.instagram.com/drafabianeleal',
  mapaEmbed: '', // [PREENCHER] link "Incorporar mapa" do Google Maps
};

export const waLink = (msg = 'Olá! Gostaria de agendar uma avaliação com a Dra. Fabiane Leal.') =>
  `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(msg)}`;

export const procedimentos = [
  {
    slug: 'eletrocauterizacao-ceratose-seborreica',
    nome: 'Eletrocauterização de ceratose seborreica',
    resumo: 'Remoção de lesões benignas e elevadas da pele com bisturi elétrico, sob anestesia local.',
    confirmado: true,
  },
  { slug: 'procedimento-2', nome: '[PREENCHER: Procedimento 2]', resumo: 'Descrição curta a partir dos posts do Instagram.', confirmado: false },
  { slug: 'procedimento-3', nome: '[PREENCHER: Procedimento 3]', resumo: 'Descrição curta a partir dos posts do Instagram.', confirmado: false },
  { slug: 'procedimento-4', nome: '[PREENCHER: Procedimento 4]', resumo: 'Descrição curta a partir dos posts do Instagram.', confirmado: false },
];

export const faq = [
  {
    p: 'Toda pinta ou mancha pode ser removida direto?',
    r: 'Não. Toda lesão deve passar por avaliação médica antes do tratamento. Na consulta, a lesão é examinada (muitas vezes com dermatoscópio) para confirmar o diagnóstico e definir se o procedimento é indicado.',
  },
  {
    p: 'A eletrocauterização dói?',
    r: 'O procedimento é feito com anestesia local, então a sensação durante a aplicação costuma ser pequena. Depois, pode haver ardência leve por alguns dias.',
  },
  {
    p: 'Como é a recuperação?',
    r: 'Em geral a paciente volta às atividades no mesmo dia. Forma-se uma casquinha que costuma sair entre 1 e 2 semanas. A área pode ficar avermelhada ou mais escura por algumas semanas, e é importante usar protetor solar e evitar sol direto conforme orientação médica.',
  },
  {
    p: 'O resultado é igual para todo mundo?',
    r: 'Não. Resultados podem variar de pessoa para pessoa, conforme o tipo de pele, o tamanho e a quantidade de lesões e os cuidados após o procedimento. Algumas lesões podem precisar de nova sessão.',
  },
  {
    p: 'Como agendo uma avaliação?',
    r: 'Pelo botão de WhatsApp em qualquer página do site ou pelo telefone do consultório.',
  },
];
