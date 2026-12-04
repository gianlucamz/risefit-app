import type {
  DivisaoPlanoTreinoAPI,
  PlanoTreinoAPI,
  PlanoTreinoExercicioAPI,
  ProgressoAlunoAPI,
} from './api';

export function gerarLetraDia(dia: number): string {
  if (!Number.isInteger(dia) || dia < 1) return 'A';
  if (dia <= 26) return String.fromCharCode(64 + dia);
  return String(dia);
}

export function obterDivisoesDoPlano(
  plano: PlanoTreinoAPI | null,
): DivisaoPlanoTreinoAPI[] {
  if (!plano) return [];

  if (Array.isArray(plano.divisoes) && plano.divisoes.length > 0) {
    return [...plano.divisoes]
      .sort((a, b) => a.dia - b.dia)
      .map((div) => {
        const letra = div.letra || gerarLetraDia(div.dia);
        const codigo = div.codigo || `Treino ${letra}`;
        return {
          ...div,
          letra,
          codigo,
          titulo: div.titulo || codigo,
          exercicios: [...(div.exercicios ?? [])].sort(
            (a, b) => (a.ordem ?? 0) - (b.ordem ?? 0),
          ),
        };
      });
  }

  const exercicios = plano.exercicios ?? [];
  if (exercicios.length === 0) return [];

  const grupos = new Map<number, DivisaoPlanoTreinoAPI>();

  for (const item of exercicios) {
    const dia = typeof item.dia === 'number' && item.dia > 0 ? item.dia : 1;
    const letra = gerarLetraDia(dia);
    const codigo = `Treino ${letra}`;

    let grupo = grupos.get(dia);
    if (!grupo) {
      grupo = {
        dia,
        letra,
        codigo,
        titulo: item.tituloDia?.trim() || codigo,
        exercicios: [],
      };
      grupos.set(dia, grupo);
    } else if (
      grupo.titulo === codigo &&
      item.tituloDia &&
      item.tituloDia.trim()
    ) {
      grupo.titulo = item.tituloDia.trim();
    }

    grupo.exercicios.push(item);
  }

  return Array.from(grupos.values())
    .sort((a, b) => a.dia - b.dia)
    .map((grupo) => ({
      ...grupo,
      exercicios: [...grupo.exercicios].sort(
        (a, b) => (a.ordem ?? 0) - (b.ordem ?? 0),
      ),
    }));
}

export function obterChaveSemanaDomingo(dataBase: Date = new Date()): string {
  const domingo = new Date(
    dataBase.getFullYear(),
    dataBase.getMonth(),
    dataBase.getDate(),
  );
  domingo.setDate(domingo.getDate() - domingo.getDay());
  const ano = domingo.getFullYear();
  const mes = String(domingo.getMonth() + 1).padStart(2, '0');
  const dia = String(domingo.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

export function formatarDuracao(segundos: number): string {
  const total = Math.max(0, Math.round(segundos));
  const horas = Math.floor(total / 3600);
  const minutos = Math.floor((total % 3600) / 60);
  return `${horas}h ${String(minutos).padStart(2, '0')}min`;
}

export function formatarDescanso(segundos?: number | null): string {
  if (segundos === null || segundos === undefined) return 'Não informado';
  if (segundos < 60) return `${segundos}s`;

  const minutos = Math.floor(segundos / 60);
  const resto = segundos % 60;
  return resto ? `${minutos}min ${resto}s` : `${minutos}min`;
}

export function formatarDetalhesExercicio(
  item: PlanoTreinoExercicioAPI,
): string {
  const partes = [`${item.series} séries`, item.repeticoes];
  if (item.carga && item.carga.trim()) {
    partes.push(`carga ${item.carga.trim()}`);
  }
  if (item.descansoSeg !== null && item.descansoSeg !== undefined) {
    partes.push(`descanso ${formatarDescanso(item.descansoSeg)}`);
  }
  return partes.join(' · ');
}

export interface ResumoSemanalCalculado {
  treinosConcluidos: number;
  metaTreinos: number;
  totalDuracaoSeg: number;
  totalCaloriasKcal: number;
  diasTreinoConcluidos: Set<number>;
}

export function calcularResumoSemanal(
  progresso: ProgressoAlunoAPI | null,
  totalDivisoes: number,
): ResumoSemanalCalculado {
  const chaveAtual = obterChaveSemanaDomingo();
  const registrosSemana = (progresso?.registros ?? []).filter(
    (r) => r.chaveSemana === chaveAtual,
  );

  let totalDuracaoSeg = 0;
  let totalCaloriasKcal = 0;
  let treinosCount = 0;
  const diasTreinoConcluidos = new Set<number>();

  for (const reg of registrosSemana) {
    totalDuracaoSeg += reg.duracaoSeg || 0;
    totalCaloriasKcal += reg.caloriasKcal || 0;
    if (reg.tipo === 'treino') {
      treinosCount += 1;
      if (typeof reg.dia === 'number' && reg.dia > 0) {
        diasTreinoConcluidos.add(reg.dia);
      }
    }
  }

  return {
    treinosConcluidos: treinosCount,
    metaTreinos: totalDivisoes > 0 ? totalDivisoes : 5,
    totalDuracaoSeg,
    totalCaloriasKcal,
    diasTreinoConcluidos,
  };
}