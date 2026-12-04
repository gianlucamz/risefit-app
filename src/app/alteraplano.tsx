import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  View,
  Text,
  Image,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  Modal,
  Alert,
} from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { BarraInferior } from "../components/BarraInferior";
import {
  criarAssinaturaAPI,
  obterPlanosAPI,
  obterUsuarioAPI,
  type PlanoDetalhes,
} from "../services/api";
import { atualizarUsuarioSessao, useSessao } from "../services/sessao";

function formatarPrecoPlano(preco: string | number): string {
  return `R$ ${Number(preco).toFixed(2).replace(".", ",")}/mês`;
}

export default function AlterarPlanoScreen() {
  const { carregando, usuario } = useSessao();
  const [planos, setPlanos] = useState<PlanoDetalhes[]>([]);
  const [carregandoPlanos, setCarregandoPlanos] = useState(true);
  const [selectedPlanId, setSelectedPlanId] = useState<number | null>(null);
  const [agree, setAgree] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erroCarregamento, setErroCarregamento] = useState<string | null>(null);
  const [menuAberto, setMenuAberto] = useState(false);

  useEffect(() => {
    if (!carregando && !usuario) {
      router.replace("/acessesuaconta?modo=cadastro");
    }
  }, [carregando, usuario]);

  useEffect(() => {
    const usuarioId = usuario?.id;
    if (!usuarioId) return;

    let ativo = true;
    const carregar = async () => {
      try {
        const [listaPlanos, dadosUsuario] = await Promise.all([
          obterPlanosAPI(),
          obterUsuarioAPI(usuarioId),
        ]);
        if (!ativo) return;
        setPlanos(listaPlanos);
        setErroCarregamento(null);
        await atualizarUsuarioSessao(dadosUsuario);

        const ativaAtual = dadosUsuario.assinaturas?.find(
          (a) => a.status === "ATIVA",
        );
        const pendenteAtual = dadosUsuario.assinaturas?.find(
          (a) => a.status === "PENDENTE",
        );
        const idPlanoAtivo = ativaAtual?.planoId ?? null;

        setSelectedPlanId((prev) => {
          if (prev !== null) return prev;
          if (
            pendenteAtual &&
            pendenteAtual.planoId !== idPlanoAtivo &&
            listaPlanos.some((p) => p.id === pendenteAtual.planoId)
          ) {
            return pendenteAtual.planoId;
          }
          return null;
        });
      } catch (error) {
        if (!ativo) return;
        setErroCarregamento(
          error instanceof Error
            ? error.message
            : "Não foi possível carregar os planos disponíveis.",
        );
      } finally {
        if (ativo) {
          setCarregandoPlanos(false);
        }
      }
    };

    void carregar();

    return () => {
      ativo = false;
    };
  }, [usuario?.id]);

  const assinaturaAtiva = usuario?.assinaturas?.find(
    (a) => a.status === "ATIVA",
  );
  const assinaturaPendente = usuario?.assinaturas?.find(
    (a) => a.status === "PENDENTE",
  );
  const planoAtual =
    (assinaturaAtiva?.planoId
      ? planos.find((p) => p.id === assinaturaAtiva.planoId)
      : null) ??
    assinaturaAtiva?.plano ??
    null;

  const novoPlano =
    selectedPlanId !== null
      ? (planos.find((p) => p.id === selectedPlanId) ?? null)
      : null;

  const mudou =
    Boolean(novoPlano) && (!planoAtual || novoPlano!.id !== planoAtual.id);

  const irPara = (rota: string) => {
    setMenuAberto(false);
    router.push(rota as any);
  };

  const handleSolicitarAlteracao = async () => {
    if (!usuario) return;

    if (!novoPlano || !mudou) {
      Alert.alert(
        "Selecione um plano",
        "Escolha um plano diferente do seu plano atual para continuar.",
      );
      return;
    }

    if (!agree) {
      Alert.alert(
        "Confirmação necessária",
        "Marque a caixa confirmando que deseja realizar a alteração com a equipe.",
      );
      return;
    }

    try {
      setSalvando(true);
      await criarAssinaturaAPI({
        usuarioId: usuario.id,
        planoId: novoPlano.id,
        status: "PENDENTE",
      });

      const dadosAtualizados = await obterUsuarioAPI(usuario.id);
      await atualizarUsuarioSessao(dadosAtualizados);
      router.replace("/cadastroconfirmado" as any);
    } catch (error) {
      Alert.alert(
        "Erro ao solicitar plano",
        error instanceof Error
          ? error.message
          : "Não foi possível enviar a solicitação de plano.",
      );
    } finally {
      setSalvando(false);
    }
  };

  if (carregando || !usuario) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingState}>
          <ActivityIndicator size="large" color="#7C3AED" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header Topo */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.push("/" as any)}
          activeOpacity={0.8}
        >
          <Image
            source={require("../../assets/risetoper.png")}
            style={styles.logoImage}
            resizeMode="contain"
          />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setMenuAberto(true)}
          activeOpacity={0.7}
        >
          <Ionicons name="menu" size={24} color="#FFF" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Voltar */}
        <TouchableOpacity
          style={styles.backButton}
          onPress={() =>
            router.canGoBack()
              ? router.back()
              : router.push("/assinatura" as any)
          }
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={16} color="#7C3AED" />
          <Text style={styles.backText}>Minha conta</Text>
        </TouchableOpacity>

        {/* Título */}
        <Text style={styles.title}>Alterar meu plano</Text>
        <Text style={styles.subtitle}>
          Compare as opções e revise suas escolhas antes de solicitar a mudança.
        </Text>

        {assinaturaPendente && (
          <View style={styles.pendingBanner}>
            <Text style={styles.pendingBannerText}>
              Você já possui uma solicitação pendente para o plano{" "}
              {assinaturaPendente.plano?.nome ||
                `#${assinaturaPendente.planoId}`}
              . Ao selecionar outro plano abaixo, sua solicitação será
              atualizada.
            </Text>
          </View>
        )}

        {carregandoPlanos ? (
          <View style={styles.loadingPlansBox}>
            <ActivityIndicator size="small" color="#7C3AED" />
            <Text style={styles.loadingPlansText}>
              Carregando planos disponíveis...
            </Text>
          </View>
        ) : erroCarregamento ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorBannerText}>{erroCarregamento}</Text>
          </View>
        ) : planos.length === 0 ? (
          <View style={styles.card}>
            <Text style={styles.planDesc}>
              Nenhum plano ativo disponível no momento.
            </Text>
          </View>
        ) : (
          planos.map((plano) => {
            const ehAtual = planoAtual?.id === plano.id;
            const ehSelecionado = selectedPlanId === plano.id && !ehAtual;

            return (
              <View
                key={plano.id}
                style={[styles.card, ehSelecionado && styles.selectedCard]}
              >
                <Text style={styles.planName}>{plano.nome}</Text>
                <Text style={styles.planPrice}>
                  {formatarPrecoPlano(plano.preco)}
                </Text>
                <Text style={styles.planDesc}>
                  {plano.descricao ||
                    "Acesso completo aos treinos e acompanhamento da plataforma."}
                </Text>
                <TouchableOpacity
                  onPress={() => router.push("/ajuda" as any)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.linkText}>
                    Consulte os benefícios e as condições do plano.
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={
                    ehSelecionado
                      ? styles.filledSelectedButton
                      : styles.outlineButton
                  }
                  onPress={() => {
                    if (!ehAtual) {
                      setSelectedPlanId(plano.id);
                    }
                  }}
                  activeOpacity={0.8}
                  disabled={ehAtual || salvando}
                >
                  <Text
                    style={
                      ehSelecionado
                        ? styles.filledSelectedButtonText
                        : styles.outlineButtonText
                    }
                  >
                    {ehAtual
                      ? "Plano atual"
                      : ehSelecionado
                        ? `${plano.nome} selecionado`
                        : `Selecionar ${plano.nome}`}
                  </Text>
                </TouchableOpacity>
              </View>
            );
          })
        )}

        {/* Card: Revisão da mudança */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Revisão da mudança</Text>

          <Text style={styles.labelSection}>Seu plano atual</Text>
          <Text style={styles.itemTitle}>
            {planoAtual?.nome || "Nenhum plano ativo"}
          </Text>
          <Text style={styles.itemValue}>
            {planoAtual ? formatarPrecoPlano(planoAtual.preco) : "R$ 0,00/mês"}
          </Text>

          <View style={styles.divider} />

          <Text style={styles.labelSection}>Novo plano selecionado</Text>
          <Text style={styles.itemTitle}>
            {novoPlano?.nome || "Selecione um plano acima"}
          </Text>
          <Text style={styles.itemValue}>
            {novoPlano ? formatarPrecoPlano(novoPlano.preco) : "—"}
          </Text>

          <View style={styles.divider} />

          <Text style={styles.labelSection}>Data da mudança</Text>
          <Text style={styles.boldDetail}>A confirmar</Text>

          <Text style={[styles.labelSection, { marginTop: 10 }]}>
            Taxa de mudança
          </Text>
          <Text style={styles.boldDetail}>A consultar</Text>

          <Text style={styles.helperTextCard}>
            Consulte as condições sobre alteração de valor. Este pagamento será
            processado no cartão ou na sua nova cobrança.
          </Text>

          {/* Checkbox */}
          <TouchableOpacity
            style={styles.checkboxContainer}
            onPress={() => setAgree(!agree)}
            activeOpacity={0.8}
          >
            <Ionicons
              name={agree ? "checkbox" : "square-outline"}
              size={20}
              color={agree ? "#7C3AED" : "#9CA3AF"}
            />
            <Text style={styles.checkboxLabel}>
              Já compreendi e desejo realizar a alteração com a equipe
            </Text>
          </TouchableOpacity>
        </View>

        {/* Botões */}
        <TouchableOpacity
          style={[
            styles.primaryButton,
            (!mudou || salvando) && styles.primaryButtonDisabled,
          ]}
          onPress={handleSolicitarAlteracao}
          activeOpacity={0.85}
          disabled={!mudou || salvando}
        >
          {salvando ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Text style={styles.primaryButtonText}>
              Solicitar alteração de plano
            </Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={() => router.push("/assinatura" as any)}
          activeOpacity={0.8}
        >
          <Text style={styles.secondaryButtonText}>Manter plano atual</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Navigation Bar Inferior */}
      <BarraInferior />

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
              {/* Explorar */}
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

              {/* Categorias */}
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

              {/* Configurações */}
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
  container: { flex: 1, backgroundColor: "#F9FAFB" },
  header: {
    backgroundColor: "#0F0F14",
    paddingHorizontal: 20,
    paddingVertical: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  logoImage: { width: 110, height: 26 },
  content: { padding: 20, paddingBottom: 40 },
  backButton: { flexDirection: "row", alignItems: "center", marginBottom: 16 },
  backText: { color: "#7C3AED", marginLeft: 4, fontWeight: "600" },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#111827",
    marginBottom: 6,
  },
  subtitle: { fontSize: 14, color: "#6B7280", marginBottom: 20 },
  card: {
    backgroundColor: "#FFF",
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  selectedCard: {
    borderColor: "#7C3AED",
    borderWidth: 1.5,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#111827",
    marginBottom: 16,
  },
  planName: { fontSize: 18, fontWeight: "bold", color: "#111827" },
  planPrice: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#7C3AED",
    marginVertical: 4,
  },
  planDesc: { fontSize: 13, color: "#4B5563", marginBottom: 10 },
  linkText: { fontSize: 11, color: "#9CA3AF", marginBottom: 14 },
  outlineButton: {
    borderWidth: 1,
    borderColor: "#E5E7EB",
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: "center",
  },
  outlineButtonText: { color: "#374151", fontWeight: "600", fontSize: 13 },
  filledSelectedButton: {
    backgroundColor: "#7C3AED",
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: "center",
  },
  filledSelectedButtonText: { color: "#FFF", fontWeight: "600", fontSize: 13 },
  labelSection: { fontSize: 12, color: "#6B7280" },
  itemTitle: { fontSize: 14, fontWeight: "bold", color: "#111827" },
  itemValue: { fontSize: 14, color: "#7C3AED", fontWeight: "600" },
  boldDetail: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#111827",
    marginTop: 2,
  },
  divider: { height: 1, backgroundColor: "#F3F4F6", marginVertical: 10 },
  helperTextCard: {
    fontSize: 11,
    color: "#9CA3AF",
    marginTop: 12,
    lineHeight: 15,
  },
  checkboxContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 14,
  },
  checkboxLabel: { fontSize: 12, color: "#4B5563", marginLeft: 8, flex: 1 },
  primaryButton: {
    backgroundColor: "#7C3AED",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 12,
  },
  primaryButtonDisabled: {
    opacity: 0.6,
  },
  loadingState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  loadingPlansBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 18,
  },
  loadingPlansText: {
    fontSize: 13,
    color: "#6B7280",
  },
  pendingBanner: {
    backgroundColor: "#FEF3C7",
    borderWidth: 1,
    borderColor: "#FDE68A",
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  pendingBannerText: {
    fontSize: 12,
    color: "#92400E",
    lineHeight: 18,
  },
  errorBanner: {
    backgroundColor: "#FEE2E2",
    borderWidth: 1,
    borderColor: "#FCA5A5",
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  errorBannerText: {
    fontSize: 12,
    color: "#B91C1C",
  },
  primaryButtonText: { color: "#FFF", fontWeight: "bold", fontSize: 15 },
  secondaryButton: {
    backgroundColor: "#FFF",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  secondaryButtonText: { color: "#374151", fontWeight: "bold", fontSize: 15 },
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
});
