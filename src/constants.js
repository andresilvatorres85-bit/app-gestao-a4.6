export const UFS = ["AC","AL","AP","AM","BA","CE","DF","ES","GO","MA","MT","MS","MG","PA","PB","PR","PE","PI","RJ","RN","RS","RO","RR","SC","SP","SE","TO"];

// Estados por extenso, para a seleção do AsPar EB (Assessor Parlamentar do Exército)
export const ESTADOS = [
  { uf: "AC", nome: "Acre" }, { uf: "AL", nome: "Alagoas" }, { uf: "AP", nome: "Amapá" },
  { uf: "AM", nome: "Amazonas" }, { uf: "BA", nome: "Bahia" }, { uf: "CE", nome: "Ceará" },
  { uf: "DF", nome: "Distrito Federal" }, { uf: "ES", nome: "Espírito Santo" }, { uf: "GO", nome: "Goiás" },
  { uf: "MA", nome: "Maranhão" }, { uf: "MT", nome: "Mato Grosso" }, { uf: "MS", nome: "Mato Grosso do Sul" },
  { uf: "MG", nome: "Minas Gerais" }, { uf: "PA", nome: "Pará" }, { uf: "PB", nome: "Paraíba" },
  { uf: "PR", nome: "Paraná" }, { uf: "PE", nome: "Pernambuco" }, { uf: "PI", nome: "Piauí" },
  { uf: "RJ", nome: "Rio de Janeiro" }, { uf: "RN", nome: "Rio Grande do Norte" }, { uf: "RS", nome: "Rio Grande do Sul" },
  { uf: "RO", nome: "Rondônia" }, { uf: "RR", nome: "Roraima" }, { uf: "SC", nome: "Santa Catarina" },
  { uf: "SP", nome: "São Paulo" }, { uf: "SE", nome: "Sergipe" }, { uf: "TO", nome: "Tocantins" },
];

// Assuntos possíveis para contatos com Assessores Parlamentares do Exército
// Assuntos dos lançamentos AsPar EB e OM.
export const ASSUNTOS_ASPAR = ["Cartilha", "Dúvida", "Emendas Parlamentares", "Execução orçamentária", "Pedidos de parlamentar", "SIOPLEEx", "Outros"];
// Nomes antigos de assunto → nome atual (lançamentos já gravados no banco).
export const ASSUNTO_RENOMEADO = { "Ajuste de emenda": "Emendas Parlamentares" };

// Órgãos/consultorias disponíveis no lançamento de Consultor
// Órgãos do lançamento "Consultor/Servidor", agrupados na lista suspensa.
// A sigla é o que se grava (em `partido`).
export const GRUPOS_ORGAOS = [
  "Consultorias e órgãos",
  "Comissões mistas do Congresso Nacional",
  "Comissões da Câmara dos Deputados",
  "Comissões do Senado Federal",
];
export const ORGAOS_CONSULTORIA = [
  { sigla: "CONOF", nome: "Consultoria de Orçamento da Câmara", grupo: "Consultorias e órgãos" },
  { sigla: "CONORF", nome: "Consultoria de Orçamento do Senado", grupo: "Consultorias e órgãos" },
  { sigla: "INOP", nome: "Instituto Nacional de Orçamento Público", grupo: "Consultorias e órgãos" },
  { sigla: "SOF", nome: "Secretaria de Orçamento Federal", grupo: "Consultorias e órgãos" },
  { sigla: "CMO", nome: "Comissão Mista de Orçamento", grupo: "Comissões mistas do Congresso Nacional" },
  { sigla: "CCAI", nome: "Comissão Mista de Controle das Atividades de Inteligência", grupo: "Comissões mistas do Congresso Nacional" },
  { sigla: "CREDN", nome: "Comissão de Relações Exteriores e de Defesa Nacional", grupo: "Comissões da Câmara dos Deputados" },
  { sigla: "CSPCCO", nome: "Comissão de Segurança Pública e Combate ao Crime Organizado", grupo: "Comissões da Câmara dos Deputados" },
  { sigla: "CCTCI", nome: "Comissão de Ciência e Tecnologia, Comunicação e Informática", grupo: "Comissões da Câmara dos Deputados" },
  { sigla: "CRE", nome: "Comissão de Relações Exteriores e Defesa Nacional", grupo: "Comissões do Senado Federal" },
  { sigla: "CSP", nome: "Comissão de Segurança Pública", grupo: "Comissões do Senado Federal" },
];

export const MESES = ["", "Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
export const MESES_LONGO = ["", "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

// role: S=Senador, AS=Asse.Sen, D=Deputado, AD=Asse.Dep, C=Consultor, AE=AsPar EB,
// OM=Organização Militar (nome da OM gravado em `partido`, como o órgão do Consultor)
export const PAPEL_LABEL = { S: "Senador", AS: "Assessor de Senador", D: "Deputado", AD: "Assessor de Deputado", C: "Consultor/Servidor", AE: "AsPar EB", OM: "Organização Militar" };
export const PAPEL_LABEL_CURTO = { S: "Senador", AS: "Asse. Sen.", D: "Deputado", AD: "Asse. Dep.", C: "Consultor", AE: "AsPar EB", OM: "OM" };
export const ESP_LABEL = { E: "Esquerda", D: "Direita", C: "Centro" };
export const ESP_COR = { E: "var(--esq)", D: "var(--dir)", C: "var(--cen)" };
