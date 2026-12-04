import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { BarraInferior } from '../components/BarraInferior';
import {
  AnelProgresso,
  calcularPercentualProgresso,
} from '../components/AnelProgresso';
import {
  atualizarPesoProgressoAPI,
  obterExerciciosAPI,
  obterPlanosTreinoAPI,
  obterProgressoAlunoAPI,
  registrarConclusaoProgressoAPI,
  type ExercicioAPI,
  type PlanoTreinoAPI,
  type ProgressoAlunoAPI,
} from '../services/api';
import { useSessao } from '../services/sessao';
import {
  calcularResumoSemanal,
  formatarDescanso,
  formatarDetalhesExercicio,
  formatarDuracao,
  obterDivisoesDoPlano,
} from '../services/treinos';

export default function ProgressoETreinosScreen() {
  const { carregando, usuario } = useSessao();
  const [menuAberto, setMenuAberto] = useState(false);
  const [carregandoDados, setCarregandoDados] = useState(true);
  const [erroDados, setErroDados] = useState<string | null>(null);

  const [planos, setPlanos] = useState<PlanoTreinoAPI[]>([]);
  const [progresso, setProgresso] = useState<ProgressoAlunoAPI | null>(null);
  const [exerciciosCatalogo, setExerciciosCatalogo] = useState<ExercicioAPI[]>(
    [],
  );

  const [diaSelecionado, setDiaSelecionado] = useState<number | null>(null);
  const [pesoInput, setPesoInput] = useState('');
  const [salvandoPeso, setSalvandoPeso] = useState(false);
  const [registrandoSessao, setRegistrandoSessao] = useState(false);
  const [buscaExercicio, setBuscaExercicio] = useState('');
  const [detalheExercicio, setDetalheExercicio] = useState<{
    exercicio: ExercicioAPI;
    observacoes?: string | null;
  } | null>(null);

  useEffect(() => {
    if (!carregando && !usuario) {
      router.replace('/acessesuaconta?modo=cadastro');
    }
  }, [carregando, usuario]);

  useFocusEffect(
    useCallback(() => {
      const usuarioId = usuario?.id;
      if (!usuarioId) return;

      let ativo = true;
      const carregar = async () => {
        try {
          const [listaPlanos, dadosProgresso, listaExercicios] =
            await Promise.all([
              obterPlanosTreinoAPI(usuarioId),
              obterProgressoAlunoAPI(usuarioId),
              obterExerciciosAPI(),
            ]);

          if (!ativo) return;
          setPlanos(listaPlanos);
          setProgresso(dadosProgresso);
          setExerciciosCatalogo(listaExercicios);
          setPesoInput(
            dadosProgresso.pesoKg !== null && dadosProgresso.pesoKg !== undefined
              ? String(dadosProgresso.pesoKg)
              : '',
          );
          setErroDados(null);
        } catch (error) {
          if (!ativo) return;
          setErroDados(
            error instanceof Error
              ? error.message
              : 'Não foi possível carregar os dados de progresso.',
          );
        } finally {
          if (ativo) {
            setCarregandoDados(false);
          }
        }
      };

      void carregar();

      return () => {
        ativo = false;
      };
    }, [usuario?.id]),
  );

  const exerciciosFiltrados = useMemo(() => {
    const termo = buscaExercicio.trim().toLowerCase();
    if (!termo) return exerciciosCatalogo.slice(0, 12);
    return exerciciosCatalogo.filter(
      (ex) =>
        ex.nome.toLowerCase().includes(termo) ||
        ex.grupoMuscular.toLowerCase().includes(termo),
    );
  }, [buscaExercicio, exerciciosCatalogo]);

  const irPara = (rota: string) => {
    setMenuAberto(false);
    router.push(rota as any);
  };

  if (carregando || !usuario) {
    return (
      <SafeAreaView style={styles.loadingScreen}>
        <StatusBar barStyle="light-content" />
        <ActivityIndicator size="large" color="#7c3aed" />
      </SafeAreaView>
    );
  }

  const planoAtivo = planos.find((p) => p.ativo) ?? planos[0] ?? null;
  const divisoes = obterDivisoesDoPlano(planoAtivo);
  const resumo = calcularResumoSemanal(progresso, divisoes.length);
  const percentualSemana = calcularPercentualProgresso(
    resumo.treinosConcluidos,
    resumo.metaTreinos,
  );
  const proximaDivisaoPendente =
    divisoes.find((d) => !resumo.diasTreinoConcluidos.has(d.dia)) ?? null;
  const divisaoAtiva =
    (diaSelecionado !== null
      ? divisoes.find((d) => d.dia === diaSelecionado)
      : null) ??
    proximaDivisaoPendente ??
    divisoes[0] ??
    null;

  const handleSalvarPeso = async () => {
    const valor = Number(pesoInput.replace(',', '.').trim());
    if (!Number.isFinite(valor) || valor <= 0 || valor > 500) {
      Alert.alert(
        'Peso inválido',
        'Informe um peso válido entre 0,1 kg e 500 kg.',
      );
      return;
    }

    try {
      setSalvandoPeso(true);
      const atualizado = await atualizarPesoProgressoAPI(usuario.id, valor);
      setProgresso((prev) => ({
        pesoKg: atualizado.pesoKg,
        pesoAtualizadoEm: atualizado.pesoAtualizadoEm,
        registros: prev?.registros ?? [],
      }));
      Alert.alert('Peso atualizado', 'Seu peso foi registrado com sucesso.');
    } catch (error) {
      Alert.alert(
        'Erro ao atualizar peso',
        error instanceof Error
          ? error.message
          : 'Não foi possível salvar seu peso.',
      );
    } finally {
      setSalvandoPeso(false);
    }
  };

  const handleRegistrarCardio = async () => {
    try {
      setRegistrandoSessao(true);
      await registrarConclusaoProgressoAPI(usuario.id, {
        tipo: 'cardio',
        codigoTreino: 'Cardio',
        duracaoSeg: 1800,
        caloriasKcal: 240,
      });
      const atualizado = await obterProgressoAlunoAPI(usuario.id);
      setProgresso(atualizado);
      Alert.alert('Cardio registrado', 'Sessão de 30 min adicionada ao histórico.');
    } catch (error) {
      Alert.alert(
        'Erro ao registrar cardio',
        error instanceof Error
          ? error.message
          : 'Não foi possível registrar a sessão.',
      );
    } finally {
      setRegistrandoSessao(false);
    }
  };

  const handleConcluirDivisao = async () => {
    if (!planoAtivo || !divisaoAtiva) return;

    try {
      setRegistrandoSessao(true);
      await registrarConclusaoProgressoAPI(usuario.id, {
        planoId: planoAtivo.id,
        dia: divisaoAtiva.dia,
        codigoTreino: divisaoAtiva.codigo,
        tipo: 'treino',
        duracaoSeg: Math.max(1800, divisaoAtiva.exercicios.length * 420),
        caloriasKcal: Math.max(180, divisaoAtiva.exercicios.length * 55),
      });
      const atualizado = await obterProgressoAlunoAPI(usuario.id);
      setProgresso(atualizado);
      Alert.alert(
        'Treino registrado',
        `${divisaoAtiva.codigo} salvo no seu histórico semanal.`,
      );
    } catch (error) {
      Alert.alert(
        'Erro ao concluir treino',
        error instanceof Error
          ? error.message
          : 'Não foi possível registrar o treino.',
      );
    } finally {
      setRegistrandoSessao(false);
    }
  };

  const sessoesRecentes = (progresso?.registros ?? []).slice(0, 5);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />

      {/* Top Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.push('/')} activeOpacity={0.8}>
          <Image
            source={require('../../assets/risetoper.png')}
            style={styles.topLogo}
            resizeMode="contain"
          />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.menuButton}
          onPress={() => setMenuAberto(true)}
          activeOpacity={0.7}
        >
          <Feather name="menu" size={24} color="#ffffff" />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => (router.canGoBack() ? router.back() : router.push('/'))}
          activeOpacity={0.7}
        >
          <Feather name="arrow-left" size={16} color="#7c3aed" />
          <Text style={styles.backText}>Área do Aluno</Text>
        </TouchableOpacity>

        <Text style={styles.pageTitle}>Progresso e Treinos</Text>
        <Text style={styles.pageSubtitle}>
          Acompanhe sua evolução semanal, seu peso corporal, plano completo e
          catálogo de exercícios.
        </Text>

        {carregandoDados ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color="#7c3aed" />
            <Text style={styles.mutedText}>Carregando dados...</Text>
          </View>
        ) : erroDados ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorBannerText}>{erroDados}</Text>
          </View>
        ) : (
          <>
            {/* Card 1: Resumo e Peso */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Resumo da semana</Text>

              <View style={styles.ringRow}>
                <AnelProgresso
                  concluidos={resumo.treinosConcluidos}
                  meta={resumo.metaTreinos}
                />
                <View style={styles.ringLabels}>
                  <Text style={styles.ringTitle}>
                    Progresso semanal ({percentualSemana}%)
                  </Text>
                  <Text style={styles.mutedText}>
                    {percentualSemana >= 100
                      ? 'Meta da semana atingida!'
                      : 'Complete suas sessões para fechar a semana.'}
                  </Text>
                </View>
              </View>

              <View style={styles.metricsRow}>
                <View style={styles.metricBox}>
                  <Text style={styles.metricValue}>
                    {resumo.treinosConcluidos}/{resumo.metaTreinos}
                  </Text>
                  <Text style={styles.metricLabel}>Treinos</Text>
                </View>
                <View style={styles.metricBox}>
                  <Text style={styles.metricValue}>
                    {formatarDuracao(resumo.totalDuracaoSeg)}
                  </Text>
                  <Text style={styles.metricLabel}>Tempo</Text>
                </View>
                <View style={styles.metricBox}>
                  <Text style={styles.metricValue}>
                    {resumo.totalCaloriasKcal} kcal
                  </Text>
                  <Text style={styles.metricLabel}>Calorias</Text>
                </View>
              </View>

              <View style={styles.divider} />

              <Text style={styles.label}>Peso corporal (kg)</Text>
              <View style={styles.weightRow}>
                <TextInput
                  style={styles.weightInput}
                  placeholder="Ex.: 74.5"
                  placeholderTextColor="#9ca3af"
                  keyboardType="decimal-pad"
                  value={pesoInput}
                  onChangeText={setPesoInput}
                  editable={!salvandoPeso}
                />
                <TouchableOpacity
                  style={styles.primarySmallButton}
                  onPress={handleSalvarPeso}
                  disabled={salvandoPeso}
                  activeOpacity={0.85}
                >
                  {salvandoPeso ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <Text style={styles.primarySmallButtonText}>Salvar peso</Text>
                  )}
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={styles.outlineButton}
                onPress={handleRegistrarCardio}
                disabled={registrandoSessao}
                activeOpacity={0.8}
              >
                <Text style={styles.outlineButtonText}>
                  Registrar cardio (30 min · 240 kcal)
                </Text>
              </TouchableOpacity>

              {proximaDivisaoPendente && planoAtivo && (
                <TouchableOpacity
                  style={styles.quickSessionButton}
                  onPress={async () => {
                    if (registrandoSessao) return;
                    try {
                      setRegistrandoSessao(true);
                      await registrarConclusaoProgressoAPI(usuario.id, {
                        planoId: planoAtivo.id,
                        dia: proximaDivisaoPendente.dia,
                        codigoTreino: proximaDivisaoPendente.codigo,
                        tipo: 'treino',
                        duracaoSeg: Math.max(
                          1800,
                          proximaDivisaoPendente.exercicios.length * 420,
                        ),
                        caloriasKcal: Math.max(
                          180,
                          proximaDivisaoPendente.exercicios.length * 55,
                        ),
                      });
                      const atualizado = await obterProgressoAlunoAPI(
                        usuario.id,
                      );
                      setProgresso(atualizado);
                      Alert.alert(
                        'Treino registrado',
                        `${proximaDivisaoPendente.codigo} salvo no seu histórico semanal.`,
                      );
                    } catch (error) {
                      Alert.alert(
                        'Erro ao concluir treino',
                        error instanceof Error
                          ? error.message
                          : 'Não foi possível registrar o treino.',
                      );
                    } finally {
                      setRegistrandoSessao(false);
                    }
                  }}
                  disabled={registrandoSessao}
                  activeOpacity={0.8}
                >
                  <Text style={styles.quickSessionButtonText}>
                    {registrandoSessao
                      ? 'Registrando...'
                      : `Concluir ${proximaDivisaoPendente.codigo}`}
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Card 2: Histórico recente */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Histórico recente</Text>
              {sessoesRecentes.length === 0 ? (
                <Text style={styles.mutedText}>
                  Nenhuma sessão registrada nas últimas semanas.
                </Text>
              ) : (
                sessoesRecentes.map((reg) => {
                  const dataTexto = new Date(reg.concluidoEm).toLocaleDateString(
                    'pt-BR',
                    { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' },
                  );
                  return (
                    <View key={reg.id} style={styles.historyRow}>
                      <View style={styles.historyInfo}>
                        <Text style={styles.historyTitle}>
                          {reg.codigoTreino ||
                            (reg.tipo === 'cardio' ? 'Cardio' : 'Treino')}
                        </Text>
                        <Text style={styles.historySub}>{dataTexto}</Text>
                      </View>
                      <Text style={styles.historyMetrics}>
                        {formatarDuracao(reg.duracaoSeg)} · {reg.caloriasKcal} kcal
                      </Text>
                    </View>
                  );
                })
              )}
            </View>

            {/* Card 3: Plano de Treino Completo */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>
                {planoAtivo?.nome || 'Meu Plano de Treino'}
              </Text>
              {!planoAtivo || divisoes.length === 0 ? (
                <Text style={styles.mutedText}>
                  Você ainda não tem um plano de treino vinculado à sua conta.
                </Text>
              ) : (
                <>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.chipsRow}
                  >
                    {divisoes.map((div) => {
                      const selecionada = divisaoAtiva?.dia === div.dia;
                      const feita = resumo.diasTreinoConcluidos.has(div.dia);
                      return (
                        <TouchableOpacity
                          key={div.dia}
                          style={[
                            styles.chip,
                            selecionada && styles.chipActive,
                          ]}
                          onPress={() => setDiaSelecionado(div.dia)}
                          activeOpacity={0.75}
                        >
                          <Text
                            style={[
                              styles.chipText,
                              selecionada && styles.chipTextActive,
                            ]}
                          >
                            {div.codigo}
                            {feita ? ' ✓' : ''}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>

                  {divisaoAtiva && (
                    <>
                      <Text style={styles.divisionTitle}>
                        {divisaoAtiva.titulo !== divisaoAtiva.codigo
                          ? `${divisaoAtiva.codigo} — ${divisaoAtiva.titulo}`
                          : divisaoAtiva.codigo}
                      </Text>

                      {divisaoAtiva.exercicios.map((item) => (
                        <TouchableOpacity
                          key={item.id}
                          style={styles.exerciseRow}
                          onPress={() => {
                            if (item.exercicio) {
                              setDetalheExercicio({
                                exercicio: item.exercicio,
                                observacoes: item.observacoes,
                              });
                            }
                          }}
                          activeOpacity={0.7}
                        >
                          <View style={styles.numberCircle}>
                            <Text style={styles.numberText}>{item.ordem}</Text>
                          </View>
                          <View style={styles.exerciseInfo}>
                            <Text style={styles.exerciseName}>
                              {item.exercicio?.nome ?? `Exercício ${item.ordem}`}
                            </Text>
                            <Text style={styles.exerciseDetails}>
                              {formatarDetalhesExercicio(item)}
                            </Text>
                          </View>
                          <Feather name="chevron-right" size={18} color="#6b7280" />
                        </TouchableOpacity>
                      ))}

                      <TouchableOpacity
                        style={styles.primaryButton}
                        onPress={handleConcluirDivisao}
                        disabled={registrandoSessao}
                        activeOpacity={0.85}
                      >
                        {registrandoSessao ? (
                          <ActivityIndicator size="small" color="#ffffff" />
                        ) : (
                          <Text style={styles.primaryButtonText}>
                            Concluir {divisaoAtiva.codigo}
                          </Text>
                        )}
                      </TouchableOpacity>
                    </>
                  )}
                </>
              )}
            </View>

            {/* Card 4: Catálogo de Exercícios */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Biblioteca de Exercícios</Text>
              <TextInput
                style={styles.searchInput}
                placeholder="Buscar por nome ou grupo muscular..."
                placeholderTextColor="#9ca3af"
                value={buscaExercicio}
                onChangeText={setBuscaExercicio}
              />

              {exerciciosFiltrados.length === 0 ? (
                <Text style={styles.mutedText}>Nenhum exercício encontrado.</Text>
              ) : (
                exerciciosFiltrados.map((ex) => (
                  <TouchableOpacity
                    key={ex.id}
                    style={styles.catalogRow}
                    onPress={() => setDetalheExercicio({ exercicio: ex })}
                    activeOpacity={0.7}
                  >
                    <View style={styles.exerciseInfo}>
                      <Text style={styles.exerciseName}>{ex.nome}</Text>
                      <Text style={styles.exerciseDetails}>
                        {ex.grupoMuscular} · {ex.nivel}
                      </Text>
                    </View>
                    <Feather name="info" size={16} color="#7c3aed" />
                  </TouchableOpacity>
                ))
              )}
            </View>
          </>
        )}
      </ScrollView>

      {/* Bottom Navigation Bar */}
      <BarraInferior />

      {/* Modal de detalhes do exercício */}
      <Modal
        visible={Boolean(detalheExercicio)}
        animationType="slide"
        transparent
        onRequestClose={() => setDetalheExercicio(null)}
      >
        <View style={styles.detailModalOverlay}>
          <View style={styles.detailModalCard}>
            <View style={styles.detailModalHeader}>
              <Text style={styles.detailModalTitle}>
                {detalheExercicio?.exercicio.nome}
              </Text>
              <TouchableOpacity
                onPress={() => setDetalheExercicio(null)}
                activeOpacity={0.7}
              >
                <Feather name="x" size={22} color="#111827" />
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.detailMeta}>
                {detalheExercicio?.exercicio.grupoMuscular} ·{' '}
                {detalheExercicio?.exercicio.nivel}
              </Text>
              {detalheExercicio?.observacoes && (
                <View style={styles.detailSection}>
                  <Text style={styles.detailSectionTitle}>Observações</Text>
                  <Text style={styles.detailText}>
                    {detalheExercicio.observacoes}
                  </Text>
                </View>
              )}
              {detalheExercicio?.exercicio.descricao && (
                <View style={styles.detailSection}>
                  <Text style={styles.detailSectionTitle}>Descrição</Text>
                  <Text style={styles.detailText}>
                    {detalheExercicio.exercicio.descricao}
                  </Text>
                </View>
              )}
              <View style={styles.detailSection}>
                <Text style={styles.detailSectionTitle}>Passo a passo</Text>
                <Text style={styles.detailText}>
                  {detalheExercicio?.exercicio.passoAPasso}
                </Text>
              </View>
              {detalheExercicio?.exercicio.errosComuns && (
                <View style={styles.detailSection}>
                  <Text style={styles.detailSectionTitle}>Erros comuns</Text>
                  <Text style={styles.detailText}>
                    {detalheExercicio.exercicio.errosComuns}
                  </Text>
                </View>
              )}
              <Text style={styles.detailDescanso}>
                Descanso recomendado: {formatarDescanso(60)}
              </Text>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Drawer lateral */}
      <Modal
        visible={menuAberto}
        animationType="fade"
        transparent
        onRequestClose={() => setMenuAberto(false)}
      >
        <View style={styles.drawerOverlay}>
          <TouchableOpacity
            style={styles.drawerBackdrop}
            activeOpacity={1}
            onPress={() => setMenuAberto(false)}
          />
          <SafeAreaView style={styles.drawerPanel}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.drawerSection}>
                <Text style={styles.drawerSectionTitle}>Navegação</Text>
                <TouchableOpacity
                  style={styles.drawerLink}
                  onPress={() => irPara('/')}
                  activeOpacity={0.7}
                >
                  <Text style={styles.drawerLinkText}>Área do Aluno</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.drawerLink}
                  onPress={() => irPara('/equipamentos')}
                  activeOpacity={0.7}
                >
                  <Text style={styles.drawerLinkText}>Loja RiseFit</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.drawerLink}
                  onPress={() => irPara('/assinatura')}
                  activeOpacity={0.7}
                >
                  <Text style={styles.drawerLinkText}>Minha conta</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.drawerLink}
                  onPress={() => irPara('/ajuda')}
                  activeOpacity={0.7}
                >
                  <Text style={styles.drawerLinkText}>Contato</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </SafeAreaView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  loadingScreen: {
    flex: 1,
    backgroundColor: '#0d0914',
    alignItems: 'center',
    justifyContent: 'center',
  },
  safeArea: {
    flex: 1,
    backgroundColor: '#0d0914',
  },
  topBar: {
    backgroundColor: '#0d0914',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  topLogo: {
    width: 110,
    height: 26,
  },
  menuButton: {
    padding: 4,
  },
  scrollView: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 28,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
  },
  backText: {
    color: '#7c3aed',
    fontSize: 13,
    fontWeight: '600',
  },
  pageTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 4,
  },
  pageSubtitle: {
    fontSize: 13,
    color: '#6b7280',
    lineHeight: 19,
    marginBottom: 16,
  },
  centerBox: {
    paddingVertical: 32,
    alignItems: 'center',
    gap: 10,
  },
  errorBanner: {
    backgroundColor: '#fee2e2',
    borderWidth: 1,
    borderColor: '#fca5a5',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  errorBannerText: {
    color: '#b91c1c',
    fontSize: 13,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  ringRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 16,
  },
  ringLabels: {
    flex: 1,
  },
  ringTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 2,
  },
  quickSessionButton: {
    marginTop: 10,
    backgroundColor: '#f5f3ff',
    borderWidth: 1,
    borderColor: '#ddd6fe',
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
  },
  quickSessionButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#7c3aed',
  },
  metricBox: {
    flex: 1,
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
  },
  metricValue: {
    fontSize: 15,
    fontWeight: '800',
    color: '#111827',
  },
  metricLabel: {
    fontSize: 11,
    color: '#6b7280',
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: '#f3f4f6',
    marginVertical: 14,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 6,
  },
  weightRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  weightInput: {
    flex: 1,
    height: 44,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 14,
    color: '#111827',
    backgroundColor: '#ffffff',
  },
  primarySmallButton: {
    backgroundColor: '#7c3aed',
    borderRadius: 8,
    paddingHorizontal: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  primarySmallButtonText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  outlineButton: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
  },
  outlineButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#111827',
  },
  mutedText: {
    fontSize: 13,
    color: '#6b7280',
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  historyInfo: {
    flex: 1,
  },
  historyTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  historySub: {
    fontSize: 11,
    color: '#6b7280',
    marginTop: 2,
  },
  historyMetrics: {
    fontSize: 12,
    fontWeight: '600',
    color: '#7c3aed',
  },
  chipsRow: {
    gap: 8,
    paddingBottom: 12,
  },
  chip: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  chipActive: {
    borderColor: '#7c3aed',
    backgroundColor: '#f5f3ff',
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
  },
  chipTextActive: {
    color: '#7c3aed',
  },
  divisionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 10,
  },
  exerciseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
  },
  numberCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1.5,
    borderColor: '#374151',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  numberText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#111827',
  },
  exerciseInfo: {
    flex: 1,
  },
  exerciseName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  exerciseDetails: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 2,
  },
  primaryButton: {
    backgroundColor: '#7c3aed',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 6,
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  searchInput: {
    height: 44,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 14,
    color: '#111827',
    marginBottom: 12,
  },
  catalogRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  detailModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'flex-end',
  },
  detailModalCard: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '80%',
  },
  detailModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  detailModalTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginRight: 12,
  },
  detailMeta: {
    fontSize: 12,
    fontWeight: '600',
    color: '#7c3aed',
    marginBottom: 8,
  },
  detailSection: {
    marginTop: 10,
  },
  detailSectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  detailText: {
    fontSize: 13,
    color: '#4b5563',
    lineHeight: 19,
  },
  detailDescanso: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 14,
  },
  drawerOverlay: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
  },
  drawerBackdrop: {
    flex: 1,
  },
  drawerPanel: {
    width: 265,
    backgroundColor: '#FFFFFF',
    height: '100%',
    borderLeftWidth: 1,
    borderLeftColor: '#E5E7EB',
  },
  drawerSection: {
    paddingHorizontal: 22,
    paddingVertical: 18,
  },
  drawerSectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 14,
  },
  drawerLink: {
    paddingVertical: 9,
  },
  drawerLinkText: {
    fontSize: 15,
    fontWeight: '400',
    color: '#374151',
  },
});
