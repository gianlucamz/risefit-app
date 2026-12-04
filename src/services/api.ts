const rawBaseUrl =
    process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000';

export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, '');

export function resolverUrlImagemMobile(url?: string | null): string {
    const limpa = url?.trim() || '';
    if (!limpa) return '';
    if (
        limpa.startsWith('http://') ||
        limpa.startsWith('https://') ||
        limpa.startsWith('file://') ||
        limpa.startsWith('content://') ||
        limpa.startsWith('data:')
    ) {
        return limpa;
    }
    return limpa.startsWith('/')
        ? `${API_BASE_URL}${limpa}`
        : `${API_BASE_URL}/${limpa}`;
}

// ---------- Helpers de resposta e erro ----------

export interface LoginPayload {
    identificador: string;
    senha: string;
}

export interface LoginResponse {
    usuario: UsuarioDetalhes;
    token?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function extrairLista<T>(dados: unknown): T[] {
    if (Array.isArray(dados)) return dados as T[];
    if (isRecord(dados) && Array.isArray(dados.data)) return dados.data as T[];
    return [];
}

function extrairMensagensErro(itens: unknown[]): string[] {
    return itens
        .map((item) => {
            if (typeof item === 'string') return item;
            if (isRecord(item) && typeof item.message === 'string') {
                return item.message;
            }
            return '';
        })
        .filter(Boolean);
}

function mensagemErroAPI(dados: unknown, status: number): string {
    if (Array.isArray(dados)) {
        const mensagens = extrairMensagensErro(dados);
        if (mensagens.length > 0) return mensagens.join('. ');
    }

    if (isRecord(dados)) {
        const mensagem = dados.message ?? dados.error;
        if (typeof mensagem === 'string') return mensagem;
        if (Array.isArray(mensagem)) {
            const mensagens = extrairMensagensErro(mensagem);
            if (mensagens.length > 0) return mensagens.join('. ');
        }
    }

    if (status === 409) return 'Este e-mail ou CPF já está cadastrado.';
    if (status === 400) return 'Dados inválidos. Verifique as informações preenchidas.';
    if (status === 401) return 'E-mail ou senha incorretos.';

    return `Não foi possível concluir a solicitação (HTTP ${status}).`;
}

async function solicitarAPI<T = unknown>(
    rota: string,
    opcoes: RequestInit = {},
): Promise<T> {
    const url = `${API_BASE_URL}${rota}`;
    const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ...((opcoes.headers as Record<string, string> | undefined) || {}),
    };

    let response: Response;
    try {
        response = await fetch(url, {
            ...opcoes,
            headers,
        });
    } catch {
        throw new Error(
            'Não foi possível conectar ao servidor. Verifique sua internet e a URL da API.',
        );
    }

    const texto = await response.text();
    let dados: unknown;

    if (texto) {
        try {
            dados = JSON.parse(texto);
        } catch {
            if (!response.ok) {
                throw new Error(mensagemErroAPI(undefined, response.status));
            }
            throw new Error('O servidor retornou uma resposta inválida.');
        }
    }

    if (!response.ok) {
        throw new Error(mensagemErroAPI(dados, response.status));
    }

    return dados as T;
}

// ---------- Autenticação e Contas de Usuário ----------

export interface EnderecoPayload {
    cep: string;
    estado: string;
    cidade: string;
    bairro: string;
    rua: string;
    numero: string;
    complemento?: string;
}

export interface CadastroUsuarioPayload {
    nome: string;
    email: string;
    senha: string;
    dataNascimento: string;
    telefone: string;
    cpf?: string;
    sexo?: string;
    urlFoto?: string | null;
    cargo?: 'ALUNO' | 'PROFISSIONAL' | 'ADMIN';
    endereco?: EnderecoPayload;
}

export interface UsuarioDetalhes {
    id: number;
    nome: string;
    email: string;
    telefone: string;
    cpf?: string | null;
    sexo?: string | null;
    urlFoto?: string | null;
    dataNascimento?: string;
    cargo?: string;
    planoId?: number | null;
    plano?: {
        id: number;
        nome: string;
        descricao?: string | null;
        preco: string | number;
        duracaoMeses: number;
    } | null;
    criadoEm?: string;
    atualizadoEm?: string;
    assinaturas?: AssinaturaDetalhes[];
    enderecos?: {
        id: number;
        cep: string;
        estado: string;
        cidade: string;
        bairro: string;
        rua: string;
        numero: string;
        complemento?: string | null;
    }[];
}

export interface UsuarioResumoAPI {
    id: number;
    nome: string;
    email: string;
    cargo?: string;
}

async function solicitarAuthAPI(rota: string, payload: object): Promise<unknown> {
    return solicitarAPI<unknown>(rota, {
        method: 'POST',
        body: JSON.stringify(payload),
    });
}

export async function loginAPI(payload: LoginPayload): Promise<LoginResponse> {
    const dados = await solicitarAuthAPI('/auth/login', payload);
    if (!isRecord(dados) || !isRecord(dados.usuario)) {
        throw new Error('O servidor retornou dados de login inválidos.');
    }
    if (dados.token !== undefined && typeof dados.token !== 'string') {
        throw new Error('O servidor retornou um token de acesso inválido.');
    }

    return {
        usuario: dados.usuario as unknown as UsuarioDetalhes,
        ...(typeof dados.token === 'string' ? { token: dados.token } : {}),
    };
}

export async function solicitarRecuperacaoSenhaAPI(email: string): Promise<void> {
    await solicitarAuthAPI('/auth/recuperar-senha', { email });
}

export async function redefinirSenhaAPI(payload: {
    token: string;
    senha: string;
}): Promise<void> {
    await solicitarAuthAPI('/auth/redefinir-senha', payload);
}

export async function cadastrarUsuarioAPI(
    payload: CadastroUsuarioPayload,
): Promise<UsuarioDetalhes> {
    const dados = await solicitarAPI<unknown>('/users', {
        method: 'POST',
        body: JSON.stringify(payload),
    });
    if (!isRecord(dados) || typeof dados.id !== 'number') {
        throw new Error('O servidor retornou dados de cadastro inválidos.');
    }
    return dados as unknown as UsuarioDetalhes;
}

export async function obterUsuariosAPI(): Promise<UsuarioResumoAPI[]> {
    const dados = await solicitarAPI<unknown>('/users', {
        method: 'GET',
        cache: 'no-store',
    });
    return extrairLista<UsuarioResumoAPI>(dados);
}

export async function obterUsuarioAPI(
    id: number | string,
): Promise<UsuarioDetalhes> {
    return solicitarAPI<UsuarioDetalhes>(`/users/${id}`, {
        method: 'GET',
        cache: 'no-store',
    });
}

export async function atualizarUsuarioAPI(
    id: number | string,
    dados: Record<string, unknown>,
): Promise<UsuarioDetalhes> {
    return solicitarAPI<UsuarioDetalhes>(`/users/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(dados),
    });
}

export async function excluirUsuarioAPI(
    id: number | string,
): Promise<{ message: string }> {
    return solicitarAPI<{ message: string }>(`/users/${id}`, {
        method: 'DELETE',
    });
}

// ---------- Planos e Alteração de Planos / Assinaturas ----------

export interface PlanoDetalhes {
    id: number;
    nome: string;
    descricao?: string | null;
    preco: string | number;
    duracaoMeses: number;
    ativo: boolean;
}

export interface AssinaturaDetalhes {
    id: number;
    usuarioId: number;
    planoId: number;
    dataInicio: string;
    dataFim?: string | null;
    status: string;
    plano?: PlanoDetalhes;
}

export async function obterPlanosAPI(): Promise<PlanoDetalhes[]> {
    return solicitarAPI<PlanoDetalhes[]>('/plans', {
        method: 'GET',
        cache: 'no-store',
    });
}

export async function criarAssinaturaAPI(dados: {
    usuarioId: number;
    planoId: number;
    status?: string;
}): Promise<AssinaturaDetalhes> {
    return solicitarAPI<AssinaturaDetalhes>('/subscriptions', {
        method: 'POST',
        body: JSON.stringify(dados),
    });
}

export async function obterAssinaturasAPI(
    usuarioId: number | string,
): Promise<AssinaturaDetalhes[]> {
    return solicitarAPI<AssinaturaDetalhes[]>(
        `/subscriptions?usuarioId=${usuarioId}`,
        {
            method: 'GET',
            cache: 'no-store',
        },
    );
}

export async function atualizarAssinaturaAPI(
    id: number,
    dados: { planoId?: number; status?: string },
): Promise<AssinaturaDetalhes> {
    return solicitarAPI<AssinaturaDetalhes>(`/subscriptions/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(dados),
    });
}

export async function cancelarAssinaturaAPI(
    id: number,
): Promise<AssinaturaDetalhes> {
    return solicitarAPI<AssinaturaDetalhes>(`/subscriptions/${id}`, {
        method: 'DELETE',
    });
}

export async function alterarPlanoUsuarioAPI(
    usuarioId: number | string,
    planoId: number,
): Promise<UsuarioDetalhes> {
    return atualizarUsuarioAPI(usuarioId, { planoId });
}

export interface CadastroAlunoComPlanoPayload {
    usuario: Omit<CadastroUsuarioPayload, 'endereco'>;
    endereco: EnderecoPayload;
    planoId: number;
}

export interface CadastroAlunoComPlanoResponse {
    usuario: UsuarioDetalhes;
    usuarioId: number;
    assinatura: AssinaturaDetalhes;
}

export async function cadastrarAlunoComPlanoAPI(
    payload: CadastroAlunoComPlanoPayload,
): Promise<CadastroAlunoComPlanoResponse> {
    const usuarioCriado = await cadastrarUsuarioAPI({
        ...payload.usuario,
        cargo: payload.usuario.cargo ?? 'ALUNO',
        endereco: payload.endereco,
    });

    const usuarioId = Number(usuarioCriado.id);
    if (!Number.isSafeInteger(usuarioId) || usuarioId <= 0) {
        throw new Error('Não foi possível identificar o usuário criado.');
    }

    const assinatura = await criarAssinaturaAPI({
        usuarioId,
        planoId: payload.planoId,
        status: 'PENDENTE',
    });

    return {
        usuario: usuarioCriado,
        usuarioId,
        assinatura,
    };
}

// ---------- Área do Aluno: Exercícios, Planos de Treino e Progresso ----------

export type NivelExercicio = 'INICIANTE' | 'INTERMEDIARIO' | 'AVANCADO';

export interface ExercicioAPI {
    id: number;
    nome: string;
    grupoMuscular: string;
    descricao?: string | null;
    passoAPasso: string;
    errosComuns?: string | null;
    nivel: NivelExercicio;
    urlVideo?: string | null;
    ativo: boolean;
    criadoEm?: string;
    atualizadoEm?: string;
}

export interface CriarExercicioPayload {
    nome: string;
    grupoMuscular: string;
    descricao?: string;
    passoAPasso: string;
    errosComuns?: string;
    nivel?: NivelExercicio;
    urlVideo?: string;
    ativo?: boolean;
}

export interface AtualizarExercicioPayload {
    nome?: string;
    grupoMuscular?: string;
    descricao?: string | null;
    passoAPasso?: string;
    errosComuns?: string | null;
    nivel?: NivelExercicio;
    urlVideo?: string | null;
    ativo?: boolean;
}

export interface ItemPlanoTreinoPayload {
    exercicioId: number;
    dia?: number;
    tituloDia?: string | null;
    ordem?: number;
    series: number;
    repeticoes: string;
    carga?: string;
    descansoSeg?: number;
    observacoes?: string;
}

export interface CriarPlanoTreinoPayload {
    usuarioId: number;
    nome: string;
    descricao?: string;
    ativo?: boolean;
    exercicios: ItemPlanoTreinoPayload[];
}

export interface PlanoTreinoExercicioAPI {
    id: number;
    planoTreinoId: number;
    exercicioId: number;
    dia?: number;
    tituloDia?: string | null;
    ordem: number;
    series: number;
    repeticoes: string;
    carga?: string | null;
    descansoSeg?: number | null;
    observacoes?: string | null;
    exercicio?: ExercicioAPI;
}

export interface DivisaoPlanoTreinoAPI {
    dia: number;
    letra: string;
    codigo: string;
    titulo: string;
    exercicios: PlanoTreinoExercicioAPI[];
}

export interface PlanoTreinoAPI {
    id: number;
    usuarioId: number;
    nome: string;
    descricao?: string | null;
    ativo: boolean;
    criadoEm?: string;
    atualizadoEm?: string;
    usuario?: {
        id: number;
        nome: string;
        email: string;
    };
    exercicios?: PlanoTreinoExercicioAPI[];
    divisoes?: DivisaoPlanoTreinoAPI[];
}

export async function obterExerciciosAPI(): Promise<ExercicioAPI[]> {
    const dados = await solicitarAPI<unknown>('/exercises', {
        method: 'GET',
        cache: 'no-store',
    });
    return extrairLista<ExercicioAPI>(dados);
}

export async function criarExercicioAPI(
    payload: CriarExercicioPayload,
): Promise<ExercicioAPI> {
    return solicitarAPI<ExercicioAPI>('/exercises', {
        method: 'POST',
        body: JSON.stringify(payload),
    });
}

export async function atualizarExercicioAPI(
    id: number,
    payload: AtualizarExercicioPayload,
): Promise<ExercicioAPI> {
    return solicitarAPI<ExercicioAPI>(`/exercises/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
    });
}

export async function excluirExercicioAPI(id: number): Promise<unknown> {
    return solicitarAPI<unknown>(`/exercises/${id}`, {
        method: 'DELETE',
    });
}

export async function obterPlanosTreinoAPI(
    usuarioId?: number,
): Promise<PlanoTreinoAPI[]> {
    const query = usuarioId ? `?usuarioId=${usuarioId}` : '';
    const dados = await solicitarAPI<unknown>(`/workout-plans${query}`, {
        method: 'GET',
        cache: 'no-store',
    });
    return extrairLista<PlanoTreinoAPI>(dados);
}

export async function criarPlanoTreinoAPI(
    payload: CriarPlanoTreinoPayload,
): Promise<PlanoTreinoAPI> {
    return solicitarAPI<PlanoTreinoAPI>('/workout-plans', {
        method: 'POST',
        body: JSON.stringify(payload),
    });
}

export async function excluirPlanoTreinoAPI(id: number): Promise<unknown> {
    return solicitarAPI<unknown>(`/workout-plans/${id}`, {
        method: 'DELETE',
    });
}

export interface RegistroProgressoAPI {
    id: string;
    concluidoEm: string;
    duracaoSeg: number;
    caloriasKcal: number;
    tipo: 'treino' | 'cardio';
    dia?: number;
    codigoTreino?: string;
    planoId?: number;
    chaveSemana: string;
}

export interface ProgressoAlunoAPI {
    pesoKg: number | null;
    pesoAtualizadoEm: string | null;
    registros: RegistroProgressoAPI[];
}

export async function obterProgressoAlunoAPI(
    usuarioId: number | string,
): Promise<ProgressoAlunoAPI> {
    return solicitarAPI<ProgressoAlunoAPI>(`/users/${usuarioId}/progress`, {
        method: 'GET',
        cache: 'no-store',
    });
}

export async function registrarConclusaoProgressoAPI(
    usuarioId: number | string,
    payload: {
        planoId?: number;
        dia?: number;
        codigoTreino?: string;
        tipo?: 'treino' | 'cardio';
        duracaoSeg?: number;
        caloriasKcal?: number;
    },
): Promise<RegistroProgressoAPI> {
    return solicitarAPI<RegistroProgressoAPI>(
        `/users/${usuarioId}/progress/completions`,
        {
            method: 'POST',
            body: JSON.stringify(payload),
        },
    );
}

export async function atualizarPesoProgressoAPI(
    usuarioId: number | string,
    pesoKg: number,
): Promise<{ pesoKg: number | null; pesoAtualizadoEm: string | null }> {
    return solicitarAPI<{ pesoKg: number | null; pesoAtualizadoEm: string | null }>(
        `/users/${usuarioId}/progress/weight`,
        {
            method: 'PUT',
            body: JSON.stringify({ pesoKg }),
        },
    );
}

// ---------- Loja Virtual: Produtos e Pedidos ----------

export type CategoriaProdutoAPI =
    | 'ROUPAS'
    | 'SUPLEMENTOS'
    | 'ACESSORIOS'
    | 'CALCADOS'
    | 'BOLSAS_E_MOCHILAS';

export interface ProdutoAPI {
    id: number;
    nome: string;
    descricao?: string | null;
    categoria?: CategoriaProdutoAPI | string | null;
    preco: string | number;
    estoque: number;
    urlImagem?: string | null;
    ativo: boolean;
    criadoEm?: string;
    atualizadoEm?: string;
}

export async function obterProdutosAPI(
    incluirInativos = false,
): Promise<ProdutoAPI[]> {
    const query = incluirInativos ? '?incluirInativos=true' : '';
    const dados = await solicitarAPI<unknown>(`/products${query}`, {
        method: 'GET',
        cache: 'no-store',
    });
    return extrairLista<ProdutoAPI>(dados);
}

export async function obterProdutoAPI(id: number | string): Promise<ProdutoAPI> {
    return solicitarAPI<ProdutoAPI>(`/products/${id}`, {
        method: 'GET',
        cache: 'no-store',
    });
}

export type StatusPedidoAPI =
    | 'PENDENTE'
    | 'CONFIRMADO'
    | 'ENVIADO'
    | 'ENTREGUE'
    | 'CANCELADO';

export interface PedidoLojaItemPayload {
    produtoId: number;
    quantidade: number;
    precoUnitario?: number;
}

export interface PedidoLojaPayload {
    usuarioId: number;
    itens: PedidoLojaItemPayload[];
    status?: StatusPedidoAPI;
}

export interface PedidoItemAPI {
    id: number;
    pedidoId: number;
    produtoId: number;
    quantidade: number;
    precoUnitario: string | number;
    subtotal: string | number;
    produto?: {
        id: number;
        nome: string;
        urlImagem?: string | null;
    };
}

export interface PedidoAPI {
    id: number;
    usuarioId: number;
    formaPagamento?: string;
    total: string | number;
    status: StatusPedidoAPI;
    criadoEm?: string;
    itens?: PedidoItemAPI[];
}

export async function criarPedidoAPI(
    payload: PedidoLojaPayload,
): Promise<PedidoAPI> {
    return solicitarAPI<PedidoAPI>('/orders', {
        method: 'POST',
        body: JSON.stringify(payload),
    });
}

export async function obterPedidosAPI(
    usuarioId?: number | string,
): Promise<PedidoAPI[]> {
    const query = usuarioId ? `?usuarioId=${usuarioId}` : '';
    const dados = await solicitarAPI<unknown>(`/orders${query}`, {
        method: 'GET',
        cache: 'no-store',
    });
    return extrairLista<PedidoAPI>(dados);
}