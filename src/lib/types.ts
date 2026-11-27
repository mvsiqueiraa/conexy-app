// Tipos espelhando supabase/migrations. Quando o projeto Supabase estiver criado,
// gere a versão oficial com: npm run db:types
export type Papel = 'empresa' | 'motorista' | 'barqueiro' | 'admin';
export type Modal = 'rodoviario' | 'fluvial' | 'misto';
export type FreteStatus =
  | 'aberto'
  | 'em_negociacao'
  | 'confirmado'
  | 'em_transito'
  | 'entregue'
  | 'concluido'
  | 'cancelado';
export type PropostaStatus = 'enviada' | 'aceita' | 'recusada' | 'retirada';

export interface Perfil {
  id: string;
  papel: Papel;
  nome: string;
  telefone: string | null;
  cidade: string | null;
  uf: string | null;
  razao_social: string | null;
  veiculo_tipo: string | null;
  capacidade_kg: number | null;
  embarcacao_nome: string | null;
  rotas: string[];
  verificado: boolean;
  created_at: string;
}

export interface Frete {
  id: string;
  empresa_id: string;
  origem_cidade: string;
  origem_uf: string;
  destino_cidade: string;
  destino_uf: string;
  modal: Modal;
  tipo_carga: string;
  peso_kg: number;
  volume_m3: number | null;
  data_coleta: string;
  valor_sugerido: number | null;
  observacoes: string | null;
  status: FreteStatus;
  transportador_id: string | null;
  proposta_aceita_id: string | null;
  valor_fechado: number | null;
  created_at: string;
  updated_at: string;
  empresa?: Pick<Perfil, 'nome' | 'cidade' | 'verificado'> | null;
}

export interface Proposta {
  id: string;
  frete_id: string;
  transportador_id: string;
  valor: number;
  data_entrega_prev: string | null;
  mensagem: string | null;
  status: PropostaStatus;
  created_at: string;
  transportador?: Pick<Perfil, 'nome' | 'papel' | 'veiculo_tipo' | 'embarcacao_nome' | 'verificado'> | null;
  frete?: Pick<Frete, 'origem_cidade' | 'destino_cidade' | 'status' | 'data_coleta'> | null;
}

export interface FreteEvento {
  id: number;
  frete_id: string;
  autor_id: string | null;
  status_de: FreteStatus | null;
  status_para: FreteStatus;
  nota: string | null;
  created_at: string;
}
