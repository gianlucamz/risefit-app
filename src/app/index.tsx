import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
  Image,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  StatusBar,
  Alert,
  Modal,
} from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import {
  obterPlanosTreinoAPI,
  obterProgressoAlunoAPI,
  registrarConclusaoProgressoAPI,
  type PlanoTreinoAPI,
  type PlanoTreinoExercicioAPI,
  type ProgressoAlunoAPI,
} from "../services/api";
import { useSessao } from "../services/sessao";
import { BarraInferior } from "../components/BarraInferior";
import {
  AnelProgresso,
  calcularPercentualProgresso,
} from "../components/AnelProgresso";
import {
  calcularResumoSemanal,
  formatarDescanso,
  formatarDetalhesExercicio,
  formatarDuracao,
  obterDivisoesDoPlano,
} from "../services/treinos";

export default function StudentAreaScreen() {
  const [menuAberto, setMenuAberto] = useState(false);
  const [planos, setPlanos] = useState<PlanoTreinoAPI[]>([]);
  const [progresso, setProgresso] = useState<ProgressoAlunoAPI | null>(null);
  const [carregandoDados, setCarregandoDados] = useState(true);
  const [erroDados, setErroDados] = useState<string | null>(null);
  const [diaSelecionado, setDiaSelecionado] = useState<number | null>(null);
  const [exercicioSelecionado, setExercicioSelecionado] =
    useState<PlanoTreinoExercicioAPI | null>(null);
  const [concluindoTreino, setConcluindoTreino] = useState(false);
  const { carregando, usuario } = useSessao();

  useEffect(() => {
    if (!carregando && !usuario) {
      router.replace("/acessesuaconta?modo=cadastro");
    }
  }, [carregando, usuario]);

  useFocusEffect(
    useCallback(() => {
      const usuarioId = usuario?.id;
      if (!usuarioId) return;

      let ativo = true;
      const carregarDados = async () => {
        try {
          const [listaPlanos, dadosProgresso] = await Promise.all([
            obterPlanosTreinoAPI(usuarioId),
            obterProgressoAlunoAPI(usuarioId),
          ]);
          if (!ativo) return;
          setPlanos(listaPlanos);
          setProgresso(dadosProgresso);
          setErroDados(null);
        } catch (error) {
          if (!ativo) return;
          setErroDados(
            error instanceof Error
              ? error.message
              : "Não foi possível carregar seus treinos e progresso.",
          );
        } finally {
          if (ativo) {
            setCarregandoDados(false);
          }
        }
      };

      void carregarDados();

      return () => {
        ativo = false;
      };
    }, [usuario?.id]),
  );

  const irPara = (rota: string) => {
    setMenuAberto(false);
    router.push(rota as any);
  };

  if (carregando || !usuario) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <StatusBar barStyle="light-content" />
        <ActivityIndicator size="large" color="#7c3aed" />
      </SafeAreaView>
    );
  }

  const planoAtivo = planos.find((p) => p.ativo) ?? planos[0] ?? null;
  const divisoes = obterDivisoesDoPlano(planoAtivo);
  const resumoSemana = calcularResumoSemanal(progresso, divisoes.length);
  const percentualSemana = calcularPercentualProgresso(
    resumoSemana.treinosConcluidos,
    resumoSemana.metaTreinos,
  );

  const proximaDivisaoPendente =
    divisoes.find((d) => !resumoSemana.diasTreinoConcluidos.has(d.dia)) ??
    null;

  const divisaoAtiva =
    (diaSelecionado !== null
      ? divisoes.find((d) => d.dia === diaSelecionado)
      : null) ??
    proximaDivisaoPendente ??
    divisoes[0] ??
    null;

  const treinoAtualConcluido = Boolean(
    divisaoAtiva && resumoSemana.diasTreinoConcluidos.has(divisaoAtiva.dia),
  );

  const weeklyStats = [
    {
      id: "time",
      label: "Tempo de treino",
      value: formatarDuracao(resumoSemana.totalDuracaoSeg),
      diff: `${resumoSemana.treinosConcluidos} sessão(ões)`,
      icon: "clock" as const,
    },
    {
      id: "calories",
      label: "Calorias gastas",
      value: `${resumoSemana.totalCaloriasKcal} kcal`,
      diff: "Esta semana",
      icon: "flame" as const,
    },
    {
      id: "weight",
      label: "Peso atual",
      value:
        progresso?.pesoKg !== null && progresso?.pesoKg !== undefined
          ? `${String(progresso.pesoKg).replace(".", ",")} kg`
          : "Não informado",
      diff: "Atualizar em Progresso",
      icon: "weight" as const,
    },
  ];

  const handleConcluirTreino = async () => {
    if (!usuario?.id || !divisaoAtiva || !planoAtivo || concluindoTreino)
      return;

    const duracaoEstimadaSeg = Math.max(
      1800,
      divisaoAtiva.exercicios.length * 420,
    );
    const caloriasEstimadas = Math.max(
      180,
      divisaoAtiva.exercicios.length * 55,
    );

    try {
      setConcluindoTreino(true);
      await registrarConclusaoProgressoAPI(usuario.id, {
        planoId: planoAtivo.id,
        dia: divisaoAtiva.dia,
        codigoTreino: divisaoAtiva.codigo,
        tipo: "treino",
        duracaoSeg: duracaoEstimadaSeg,
        caloriasKcal: caloriasEstimadas,
      });

      const progressoAtualizado = await obterProgressoAlunoAPI(usuario.id);
      setProgresso(progressoAtualizado);
      Alert.alert(
        "Treino concluído!",
        `${divisaoAtiva.codigo} registrado no seu progresso semanal.`,
      );
    } catch (error) {
      Alert.alert(
        "Erro ao registrar treino",
        error instanceof Error
          ? error.message
          : "Não foi possível registrar a conclusão do treino.",
      );
    } finally {
      setConcluindoTreino(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />

      {/* Top Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.push("/")} activeOpacity={0.8}>
          <Image
            source={require("../../assets/risetoper.png")}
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
        {/* Banner Hero Escuro */}
        <View style={styles.heroBanner}>
          <View style={styles.heroPurpleAccent} />

          <View style={styles.heroImageWrapper}>
            <Image
              source={{
                uri: "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=800&q=80",
              }}
              style={styles.heroImage}
              resizeMode="cover"
            />
          </View>

          <View style={styles.dotsGrid}>
            {[0, 1, 2].map((row) => (
              <View key={row} style={styles.dotsRow}>
                {[0, 1, 2, 3].map((col) => (
                  <View key={col} style={styles.dot} />
                ))}
              </View>
            ))}
          </View>

          <View style={styles.heroTitleContainer}>
            <Text style={styles.heroTitleWhite}>ÁREA DO</Text>
            <Text style={styles.heroTitlePurple}>ALUNO</Text>
          </View>

          <View style={styles.chevronsContainer}>
            <View style={[styles.chevronPurple, { top: 0, left: 0 }]} />
            <View style={[styles.chevronPurple, { top: 18, left: 4 }]} />
            <View style={[styles.chevronPurple, { top: 36, left: 8 }]} />
          </View>
        </View>

        <View style={styles.cardsArea}>
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <View>
                <Text style={styles.cardTitle}>Treino de hoje</Text>
                {divisaoAtiva && (
                  <Text style={styles.cardSubLabel}>
                    {divisaoAtiva.titulo !== divisaoAtiva.codigo
                      ? `${divisaoAtiva.codigo} — ${divisaoAtiva.titulo}`
                      : divisaoAtiva.codigo}
                  </Text>
                )}
              </View>
              <TouchableOpacity
                onPress={() => router.push("/explore")}
                activeOpacity={0.7}
              >
                <Text style={styles.linkText}>Ver todos →</Text>
              </TouchableOpacity>
            </View>

            {divisoes.length > 1 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.divisoesTabs}
              >
                {divisoes.map((div) => {
                  const selecionada = divisaoAtiva?.dia === div.dia;
                  const feita = resumoSemana.diasTreinoConcluidos.has(div.dia);
                  return (
                    <TouchableOpacity
                      key={div.dia}
                      style={[
                        styles.divisaoChip,
                        selecionada && styles.divisaoChipActive,
                      ]}
                      onPress={() => setDiaSelecionado(div.dia)}
                      activeOpacity={0.75}
                    >
                      <Text
                        style={[
                          styles.divisaoChipText,
                          selecionada && styles.divisaoChipTextActive,
                        ]}
                      >
                        {div.codigo}
                        {feita ? " ✓" : ""}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            )}

            {carregandoDados ? (
              <View style={styles.cardLoadingBox}>
                <ActivityIndicator size="small" color="#7c3aed" />
                <Text style={styles.cardEmptyText}>
                  Carregando seu treino...
                </Text>
              </View>
            ) : erroDados ? (
              <Text style={styles.cardErrorText}>{erroDados}</Text>
            ) : !divisaoAtiva || divisaoAtiva.exercicios.length === 0 ? (
              <Text style={styles.cardEmptyText}>
                Você ainda não possui um plano de treino vinculado à sua conta.
              </Text>
            ) : (
              <>
                <View style={styles.exerciseList}>
                  {divisaoAtiva.exercicios.map((item) => {
                    const nomeExercicio =
                      item.exercicio?.nome ?? `Exercício ${item.ordem}`;

                    return (
                      <TouchableOpacity
                        key={item.id}
                        style={styles.exerciseRow}
                        onPress={() => setExercicioSelecionado(item)}
                        activeOpacity={0.7}
                      >
                        <View style={styles.numberCircle}>
                          <Text style={styles.numberCircleText}>
                            {item.ordem}
                          </Text>
                        </View>

                        <View style={styles.exerciseInfo}>
                          <Text style={styles.exerciseName}>
                            {nomeExercicio}
                          </Text>
                          <Text style={styles.exerciseDetails}>
                            {formatarDetalhesExercicio(item)}
                          </Text>
                        </View>

                        <Feather
                          name="chevron-right"
                          size={18}
                          color="#6b7280"
                        />
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <TouchableOpacity
                  style={[
                    styles.completeWorkoutButton,
                    treinoAtualConcluido && styles.completeWorkoutButtonDone,
                    concluindoTreino && styles.completeWorkoutButtonDisabled,
                  ]}
                  onPress={handleConcluirTreino}
                  activeOpacity={0.85}
                  disabled={concluindoTreino}
                >
                  {concluindoTreino ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <Text style={styles.completeWorkoutButtonText}>
                      {treinoAtualConcluido
                        ? `${divisaoAtiva.codigo} concluído esta semana ✓`
                        : `Concluir ${divisaoAtiva.codigo}`}
                    </Text>
                  )}
                </TouchableOpacity>
              </>
            )}
          </View>

          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>Resumo da semana</Text>
              <TouchableOpacity
                onPress={() => router.push("/explore")}
                activeOpacity={0.7}
              >
                <Text style={styles.linkText}>Ver detalhes →</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.progressSection}>
              <AnelProgresso
                concluidos={resumoSemana.treinosConcluidos}
                meta={resumoSemana.metaTreinos}
              />

              <View style={styles.progressLabels}>
                <Text style={styles.progressTitle}>
                  Treino ({percentualSemana}%)
                </Text>
                <Text style={styles.progressSubtitle}>
                  {percentualSemana >= 100
                    ? "Meta semanal concluída!"
                    : "Treinos concluídos na semana"}
                </Text>
              </View>
            </View>

            {proximaDivisaoPendente && planoAtivo && (
              <TouchableOpacity
                style={[
                  styles.quickProgressButton,
                  concluindoTreino && styles.completeWorkoutButtonDisabled,
                ]}
                onPress={async () => {
                  if (concluindoTreino) return;
                  try {
                    setConcluindoTreino(true);
                    await registrarConclusaoProgressoAPI(usuario.id, {
                      planoId: planoAtivo.id,
                      dia: proximaDivisaoPendente.dia,
                      codigoTreino: proximaDivisaoPendente.codigo,
                      tipo: "treino",
                      duracaoSeg: Math.max(
                        1800,
                        proximaDivisaoPendente.exercicios.length * 420,
                      ),
                      caloriasKcal: Math.max(
                        180,
                        proximaDivisaoPendente.exercicios.length * 55,
                      ),
                    });
                    const progressoAtualizado =
                      await obterProgressoAlunoAPI(usuario.id);
                    setProgresso(progressoAtualizado);
                    Alert.alert(
                      "Treino registrado!",
                      `${proximaDivisaoPendente.codigo} adicionado ao resumo semanal.`,
                    );
                  } catch (error) {
                    Alert.alert(
                      "Erro ao registrar treino",
                      error instanceof Error
                        ? error.message
                        : "Não foi possível registrar a conclusão.",
                    );
                  } finally {
                    setConcluindoTreino(false);
                  }
                }}
                activeOpacity={0.85}
                disabled={concluindoTreino}
              >
                <Text style={styles.quickProgressButtonText}>
                  {concluindoTreino
                    ? "Registrando..."
                    : `Registrar ${proximaDivisaoPendente.codigo} agora`}
                </Text>
              </TouchableOpacity>
            )}

            <View style={styles.statsList}>
              {weeklyStats.map((stat, index) => (
                <TouchableOpacity
                  key={stat.id}
                  style={[
                    styles.statRow,
                    index === weeklyStats.length - 1 && styles.statRowLast,
                  ]}
                  onPress={() => router.push("/explore")}
                  activeOpacity={0.7}
                >
                  <View style={styles.statIconCircle}>
                    {stat.icon === "clock" && (
                      <Feather name="clock" size={18} color="#374151" />
                    )}
                    {stat.icon === "flame" && (
                      <MaterialCommunityIcons
                        name="fire"
                        size={19}
                        color="#374151"
                      />
                    )}
                    {stat.icon === "weight" && (
                      <MaterialCommunityIcons
                        name="weight"
                        size={18}
                        color="#374151"
                      />
                    )}
                  </View>

                  <View style={styles.statTextGroup}>
                    <Text style={styles.statLabel}>{stat.label}</Text>
                    <Text style={styles.statValue}>{stat.value}</Text>
                  </View>

                  <Text style={styles.statDiff}>{stat.diff}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Bottom Navigation Bar */}
      <BarraInferior />

      {/* Modal de detalhes do exercício */}
      <Modal
        visible={Boolean(exercicioSelecionado)}
        animationType="slide"
        transparent
        onRequestClose={() => setExercicioSelecionado(null)}
      >
        <View style={styles.detailModalOverlay}>
          <View style={styles.detailModalCard}>
            <View style={styles.detailModalHeader}>
              <Text style={styles.detailModalTitle}>
                {exercicioSelecionado?.exercicio?.nome ||
                  "Detalhes do exercício"}
              </Text>
              <TouchableOpacity
                onPress={() => setExercicioSelecionado(null)}
                activeOpacity={0.7}
              >
                <Feather name="x" size={22} color="#111827" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {exercicioSelecionado?.exercicio?.grupoMuscular && (
                <Text style={styles.detailMeta}>
                  {exercicioSelecionado.exercicio.grupoMuscular} ·{" "}
                  {exercicioSelecionado.exercicio.nivel}
                </Text>
              )}

              <Text style={styles.detailLine}>
                Séries: {exercicioSelecionado?.series} | Repetições:{" "}
                {exercicioSelecionado?.repeticoes}
                {exercicioSelecionado?.carga
                  ? ` | Carga: ${exercicioSelecionado.carga}`
                  : ""}{" "}
                | Descanso:{" "}
                {formatarDescanso(exercicioSelecionado?.descansoSeg)}
              </Text>

              {exercicioSelecionado?.observacoes && (
                <View style={styles.detailSection}>
                  <Text style={styles.detailSectionTitle}>Observações</Text>
                  <Text style={styles.detailText}>
                    {exercicioSelecionado.observacoes}
                  </Text>
                </View>
              )}

              {exercicioSelecionado?.exercicio?.passoAPasso && (
                <View style={styles.detailSection}>
                  <Text style={styles.detailSectionTitle}>Passo a passo</Text>
                  <Text style={styles.detailText}>
                    {exercicioSelecionado.exercicio.passoAPasso}
                  </Text>
                </View>
              )}

              {exercicioSelecionado?.exercicio?.errosComuns && (
                <View style={styles.detailSection}>
                  <Text style={styles.detailSectionTitle}>Erros comuns</Text>
                  <Text style={styles.detailText}>
                    {exercicioSelecionado.exercicio.errosComuns}
                  </Text>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Barra lateral abrindo pela direita */}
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
                <Text style={styles.drawerSectionTitle}>Explorar</Text>
                <TouchableOpacity
                  style={styles.drawerLink}
                  onPress={() => irPara("/equipamentos")}
                  activeOpacity={0.7}
                >
                  <Text style={styles.drawerLinkText}>Mais vendidos</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.drawerLink}
                  onPress={() => irPara("/equipamentos")}
                  activeOpacity={0.7}
                >
                  <Text style={styles.drawerLinkText}>
                    Novidades na RiseFit
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.drawerLink}
                  onPress={() => irPara("/equipamentos")}
                  activeOpacity={0.7}
                >
                  <Text style={styles.drawerLinkText}>Produtos em Alta</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.drawerDivider} />

              <View style={styles.drawerSection}>
                <Text style={styles.drawerSectionTitle}>Categorias</Text>
                <TouchableOpacity
                  style={styles.drawerLink}
                  onPress={() => irPara("/equipamentos")}
                  activeOpacity={0.7}
                >
                  <Text style={styles.drawerLinkText}>Roupas</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.drawerLink}
                  onPress={() => irPara("/equipamentos")}
                  activeOpacity={0.7}
                >
                  <Text style={styles.drawerLinkText}>Suplementos</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.drawerLink}
                  onPress={() => irPara("/equipamentos")}
                  activeOpacity={0.7}
                >
                  <Text style={styles.drawerLinkText}>Acessórios</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.drawerLink}
                  onPress={() => irPara("/equipamentos")}
                  activeOpacity={0.7}
                >
                  <Text style={styles.drawerLinkText}>Calçados</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.drawerLink}
                  onPress={() => irPara("/equipamentos")}
                  activeOpacity={0.7}
                >
                  <Text style={styles.drawerLinkText}>Bolsas e mochilas</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.drawerDivider} />

              <View style={styles.drawerSection}>
                <Text style={styles.drawerSectionTitle}>Configurações</Text>
                <TouchableOpacity
                  style={styles.drawerLink}
                  onPress={() => irPara("/acessesuaconta")}
                  activeOpacity={0.7}
                >
                  <Text style={styles.drawerLinkText}>Faça seu login</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.drawerLink}
                  onPress={() => irPara("/ajuda")}
                  activeOpacity={0.7}
                >
                  <Text style={styles.drawerLinkText}>Contato</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.drawerLink}
                  onPress={() => irPara("/assinatura")}
                  activeOpacity={0.7}
                >
                  <Text style={styles.drawerLinkText}>Minha conta</Text>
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
  loadingContainer: {
    flex: 1,
    backgroundColor: "#0d0914",
    alignItems: "center",
    justifyContent: "center",
  },
  safeArea: {
    flex: 1,
    backgroundColor: "#0d0914",
  },
  topBar: {
    backgroundColor: "#0d0914",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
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
    backgroundColor: "#f3f4f6",
  },
  scrollContent: {
    paddingBottom: 24,
  },
  heroBanner: {
    backgroundColor: "#0b0910",
    paddingTop: 14,
    paddingBottom: 26,
    paddingHorizontal: 18,
    position: "relative",
    overflow: "hidden",
  },
  heroPurpleAccent: {
    position: "absolute",
    top: 10,
    left: 0,
    width: 24,
    height: 90,
    backgroundColor: "#7c3aed",
    transform: [{ skewY: "-18deg" }],
  },
  heroImageWrapper: {
    width: "62%",
    height: 155,
    borderRadius: 4,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  heroImage: {
    width: "100%",
    height: "100%",
  },
  dotsGrid: {
    position: "absolute",
    top: 18,
    right: 28,
    gap: 10,
  },
  dotsRow: {
    flexDirection: "row",
    gap: 14,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: "#6d28d9",
  },
  heroTitleContainer: {
    position: "absolute",
    right: 20,
    top: 78,
    alignItems: "flex-end",
  },
  heroTitleWhite: {
    color: "#ffffff",
    fontSize: 30,
    fontWeight: "900",
    fontStyle: "italic",
    letterSpacing: -0.5,
    lineHeight: 32,
  },
  heroTitlePurple: {
    color: "#7c3aed",
    fontSize: 34,
    fontWeight: "900",
    fontStyle: "italic",
    letterSpacing: -0.5,
    lineHeight: 36,
  },
  chevronsContainer: {
    position: "absolute",
    bottom: 12,
    left: 56,
    width: 40,
    height: 62,
  },
  chevronPurple: {
    width: 14,
    height: 18,
    backgroundColor: "#7c3aed",
    transform: [{ skewX: "-25deg" }],
    borderRadius: 2,
  },
  cardsArea: {
    paddingHorizontal: 14,
    paddingTop: 18,
    gap: 18,
  },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 18,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
  },
  linkText: {
    fontSize: 12,
    fontWeight: "500",
    color: "#7c3aed",
  },
  exerciseList: {
    gap: 10,
  },
  exerciseRow: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    backgroundColor: "#ffffff",
  },
  numberCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1.5,
    borderColor: "#374151",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  numberCircleText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#111827",
  },
  exerciseInfo: {
    flex: 1,
  },
  exerciseName: {
    fontSize: 14,
    fontWeight: "600",
    color: "#111827",
    marginBottom: 2,
  },
  exerciseDetails: {
    fontSize: 12,
    color: "#6b7280",
  },
  progressSection: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
    gap: 18,
  },
  quickProgressButton: {
    backgroundColor: "#f5f3ff",
    borderWidth: 1,
    borderColor: "#ddd6fe",
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: "center",
    marginBottom: 14,
  },
  quickProgressButtonText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#7c3aed",
  },
  progressLabels: {
    flex: 1,
  },
  progressTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 2,
  },
  progressSubtitle: {
    fontSize: 13,
    color: "#6b7280",
  },
  statsList: {
    marginTop: 4,
  },
  statRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f3f4f6",
  },
  statRowLast: {
    borderBottomWidth: 0,
    paddingBottom: 4,
  },
  statIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#e5e7eb",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  statTextGroup: {
    flex: 1,
  },
  statLabel: {
    fontSize: 11,
    color: "#6b7280",
    marginBottom: 2,
  },
  statValue: {
    fontSize: 14,
    fontWeight: "700",
    color: "#111827",
  },
  statDiff: {
    fontSize: 11,
    color: "#6b7280",
    fontWeight: "500",
  },
  drawerOverlay: {
    flex: 1,
    flexDirection: "row",
    backgroundColor: "rgba(0, 0, 0, 0.35)",
  },
  drawerBackdrop: {
    flex: 1,
  },
  drawerPanel: {
    width: 265,
    backgroundColor: "#FFFFFF",
    height: "100%",
    borderLeftWidth: 1,
    borderLeftColor: "#E5E7EB",
  },
  drawerSection: {
    paddingHorizontal: 22,
    paddingVertical: 18,
  },
  drawerSectionTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#111827",
    marginBottom: 14,
  },
  drawerLink: {
    paddingVertical: 9,
  },
  drawerLinkText: {
    fontSize: 15,
    fontWeight: "400",
    color: "#374151",
  },
  drawerDivider: {
    height: 1,
    backgroundColor: "#D1D5DB",
    width: "100%",
  },
  cardSubLabel: {
    fontSize: 12,
    color: "#6b7280",
    marginTop: 2,
  },
  divisoesTabs: {
    gap: 8,
    paddingBottom: 12,
  },
  divisaoChip: {
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: "#ffffff",
  },
  divisaoChipActive: {
    borderColor: "#7c3aed",
    backgroundColor: "#f5f3ff",
  },
  divisaoChipText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#374151",
  },
  divisaoChipTextActive: {
    color: "#7c3aed",
  },
  cardLoadingBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 14,
  },
  cardEmptyText: {
    fontSize: 13,
    color: "#6b7280",
    lineHeight: 19,
  },
  cardErrorText: {
    fontSize: 13,
    color: "#dc2626",
    lineHeight: 19,
  },
  completeWorkoutButton: {
    marginTop: 14,
    backgroundColor: "#7c3aed",
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
  },
  completeWorkoutButtonDone: {
    backgroundColor: "#059669",
  },
  completeWorkoutButtonDisabled: {
    opacity: 0.7,
  },
  completeWorkoutButtonText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "700",
  },
  detailModalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.45)",
    justifyContent: "flex-end",
  },
  detailModalCard: {
    backgroundColor: "#ffffff",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: "80%",
  },
  detailModalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  detailModalTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
    marginRight: 12,
  },
  detailMeta: {
    fontSize: 12,
    fontWeight: "600",
    color: "#7c3aed",
    marginBottom: 8,
  },
  detailLine: {
    fontSize: 13,
    color: "#374151",
    fontWeight: "600",
    marginBottom: 12,
  },
  detailSection: {
    marginTop: 10,
  },
  detailSectionTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 4,
  },
  detailText: {
    fontSize: 13,
    color: "#4b5563",
    lineHeight: 19,
  },
});
