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
export const ASSUNTOS_ASPAR = ["Cartilha", "Dúvida", "Ajuste de emenda", "Execução orçamentária", "Pedidos de parlamentar", "Outros"];

// Órgãos/consultorias disponíveis no lançamento de Consultor
// Órgãos do lançamento "Consultor/Servidor", agrupados na lista suspensa.
// A sigla é o que se grava (em `partido`); "CE" existe nas duas Casas, daí o
// sufixo (Câmara)/(Senado).
export const GRUPOS_ORGAOS = [
  "Consultorias e órgãos",
  "Comissões mistas permanentes do Congresso Nacional",
  "Comissões permanentes da Câmara dos Deputados",
  "Comissões permanentes do Senado Federal",
];
export const ORGAOS_CONSULTORIA = [
  { sigla: "CONOF", nome: "Consultoria de Orçamento da Câmara", grupo: "Consultorias e órgãos" },
  { sigla: "CONORF", nome: "Consultoria de Orçamento do Senado", grupo: "Consultorias e órgãos" },
  { sigla: "INOP", nome: "Instituto Nacional de Orçamento Público", grupo: "Consultorias e órgãos" },
  { sigla: "CMO", nome: "Comissão Mista de Orçamento", grupo: "Comissões mistas permanentes do Congresso Nacional" },
  { sigla: "CMMC", nome: "Comissão Mista de Mudanças Climáticas", grupo: "Comissões mistas permanentes do Congresso Nacional" },
  { sigla: "CCAI", nome: "Comissão Mista de Controle das Atividades de Inteligência", grupo: "Comissões mistas permanentes do Congresso Nacional" },
  { sigla: "CMCVM", nome: "Comissão Mista de Combate à Violência contra a Mulher", grupo: "Comissões mistas permanentes do Congresso Nacional" },
  { sigla: "CMMIR", nome: "Comissão Mista de Migrações Internacionais e Refugiados", grupo: "Comissões mistas permanentes do Congresso Nacional" },
  { sigla: "CPCMS", nome: "Representação Brasileira no Parlamento do Mercosul", grupo: "Comissões mistas permanentes do Congresso Nacional" },
  { sigla: "CAPADR", nome: "Comissão de Agricultura, Pecuária, Abastecimento e Desenvolvimento Rural", grupo: "Comissões permanentes da Câmara dos Deputados" },
  { sigla: "CAPOVOS", nome: "Comissão da Amazônia e dos Povos Originários e Tradicionais", grupo: "Comissões permanentes da Câmara dos Deputados" },
  { sigla: "CASP", nome: "Comissão de Administração e Serviço Público", grupo: "Comissões permanentes da Câmara dos Deputados" },
  { sigla: "CCJC", nome: "Comissão de Constituição e Justiça e de Cidadania", grupo: "Comissões permanentes da Câmara dos Deputados" },
  { sigla: "CCOM", nome: "Comissão de Comunicação", grupo: "Comissões permanentes da Câmara dos Deputados" },
  { sigla: "CCTI", nome: "Comissão de Ciência, Tecnologia e Inovação", grupo: "Comissões permanentes da Câmara dos Deputados" },
  { sigla: "CCULT", nome: "Comissão de Cultura", grupo: "Comissões permanentes da Câmara dos Deputados" },
  { sigla: "CDC", nome: "Comissão de Defesa do Consumidor", grupo: "Comissões permanentes da Câmara dos Deputados" },
  { sigla: "CDE", nome: "Comissão de Desenvolvimento Econômico", grupo: "Comissões permanentes da Câmara dos Deputados" },
  { sigla: "CDHMIR", nome: "Comissão de Direitos Humanos, Minorias e Igualdade Racial", grupo: "Comissões permanentes da Câmara dos Deputados" },
  { sigla: "CDU", nome: "Comissão de Desenvolvimento Urbano", grupo: "Comissões permanentes da Câmara dos Deputados" },
  { sigla: "CE (Câmara)", nome: "Comissão de Educação", grupo: "Comissões permanentes da Câmara dos Deputados" },
  { sigla: "CESPO", nome: "Comissão do Esporte", grupo: "Comissões permanentes da Câmara dos Deputados" },
  { sigla: "CFFC", nome: "Comissão de Fiscalização Financeira e Controle", grupo: "Comissões permanentes da Câmara dos Deputados" },
  { sigla: "CFT", nome: "Comissão de Finanças e Tributação", grupo: "Comissões permanentes da Câmara dos Deputados" },
  { sigla: "CICS", nome: "Comissão de Indústria, Comércio e Serviços", grupo: "Comissões permanentes da Câmara dos Deputados" },
  { sigla: "CIDOSO", nome: "Comissão de Defesa dos Direitos da Pessoa Idosa", grupo: "Comissões permanentes da Câmara dos Deputados" },
  { sigla: "CINDRE", nome: "Comissão de Integração Nacional e Desenvolvimento Regional", grupo: "Comissões permanentes da Câmara dos Deputados" },
  { sigla: "CLP", nome: "Comissão de Legislação Participativa", grupo: "Comissões permanentes da Câmara dos Deputados" },
  { sigla: "CMADS", nome: "Comissão de Meio Ambiente e Desenvolvimento Sustentável", grupo: "Comissões permanentes da Câmara dos Deputados" },
  { sigla: "CME", nome: "Comissão de Minas e Energia", grupo: "Comissões permanentes da Câmara dos Deputados" },
  { sigla: "CMULHER", nome: "Comissão de Defesa dos Direitos da Mulher", grupo: "Comissões permanentes da Câmara dos Deputados" },
  { sigla: "CPASF", nome: "Comissão de Previdência, Assistência Social, Infância, Adolescência e Família", grupo: "Comissões permanentes da Câmara dos Deputados" },
  { sigla: "CPD", nome: "Comissão de Defesa dos Direitos das Pessoas com Deficiência", grupo: "Comissões permanentes da Câmara dos Deputados" },
  { sigla: "CREDN", nome: "Comissão de Relações Exteriores e de Defesa Nacional", grupo: "Comissões permanentes da Câmara dos Deputados" },
  { sigla: "CSAUDE", nome: "Comissão de Saúde", grupo: "Comissões permanentes da Câmara dos Deputados" },
  { sigla: "CSPCCO", nome: "Comissão de Segurança Pública e Combate ao Crime Organizado", grupo: "Comissões permanentes da Câmara dos Deputados" },
  { sigla: "CTRAB", nome: "Comissão de Trabalho", grupo: "Comissões permanentes da Câmara dos Deputados" },
  { sigla: "CTUR", nome: "Comissão de Turismo", grupo: "Comissões permanentes da Câmara dos Deputados" },
  { sigla: "CVT", nome: "Comissão de Viação e Transportes", grupo: "Comissões permanentes da Câmara dos Deputados" },
  { sigla: "CAE", nome: "Comissão de Assuntos Econômicos", grupo: "Comissões permanentes do Senado Federal" },
  { sigla: "CAS", nome: "Comissão de Assuntos Sociais", grupo: "Comissões permanentes do Senado Federal" },
  { sigla: "CCDD", nome: "Comissão de Comunicação e Direito Digital", grupo: "Comissões permanentes do Senado Federal" },
  { sigla: "CCJ", nome: "Comissão de Constituição, Justiça e Cidadania", grupo: "Comissões permanentes do Senado Federal" },
  { sigla: "CCT", nome: "Comissão de Ciência, Tecnologia, Inovação e Informática", grupo: "Comissões permanentes do Senado Federal" },
  { sigla: "CDD", nome: "Comissão de Defesa da Democracia", grupo: "Comissões permanentes do Senado Federal" },
  { sigla: "CDH", nome: "Comissão de Direitos Humanos e Legislação Participativa", grupo: "Comissões permanentes do Senado Federal" },
  { sigla: "CDR", nome: "Comissão de Desenvolvimento Regional e Turismo", grupo: "Comissões permanentes do Senado Federal" },
  { sigla: "CE (Senado)", nome: "Comissão de Educação e Cultura", grupo: "Comissões permanentes do Senado Federal" },
  { sigla: "CEsp", nome: "Comissão de Esporte", grupo: "Comissões permanentes do Senado Federal" },
  { sigla: "CI", nome: "Comissão de Serviços de Infraestrutura", grupo: "Comissões permanentes do Senado Federal" },
  { sigla: "CMA", nome: "Comissão de Meio Ambiente", grupo: "Comissões permanentes do Senado Federal" },
  { sigla: "CRA", nome: "Comissão de Agricultura e Reforma Agrária", grupo: "Comissões permanentes do Senado Federal" },
  { sigla: "CRE", nome: "Comissão de Relações Exteriores e Defesa Nacional", grupo: "Comissões permanentes do Senado Federal" },
  { sigla: "CSP", nome: "Comissão de Segurança Pública", grupo: "Comissões permanentes do Senado Federal" },
  { sigla: "CTFC", nome: "Comissão de Transparência, Governança, Fiscalização e Controle e Defesa do Consumidor", grupo: "Comissões permanentes do Senado Federal" },
];

export const MESES = ["", "Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
export const MESES_LONGO = ["", "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

// role: S=Senador, AS=Asse.Sen, D=Deputado, AD=Asse.Dep, C=Consultor, AE=AsPar EB,
// OM=Organização Militar (nome da OM gravado em `partido`, como o órgão do Consultor)
export const PAPEL_LABEL = { S: "Senador", AS: "Assessor de Senador", D: "Deputado", AD: "Assessor de Deputado", C: "Consultor/Servidor", AE: "AsPar EB", OM: "Organização Militar" };
export const PAPEL_LABEL_CURTO = { S: "Senador", AS: "Asse. Sen.", D: "Deputado", AD: "Asse. Dep.", C: "Consultor", AE: "AsPar EB", OM: "OM" };
export const ESP_LABEL = { E: "Esquerda", D: "Direita", C: "Centro" };
export const ESP_COR = { E: "var(--esq)", D: "var(--dir)", C: "var(--cen)" };
