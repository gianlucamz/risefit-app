import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  View,
  Text,
  TextInput,
  Image,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  Alert,
  Modal,
} from "react-native";
import { router } from "expo-router";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { BarraInferior } from "../components/BarraInferior";
import {
  obterProdutosAPI,
  resolverUrlImagemMobile,
  type ProdutoAPI,
} from "../services/api";
import {
  formatarMoedaBRL,
  rotuloCategoriaProduto,
  useCarrinho,
} from "../services/carrinho";

function mascararCep(valor: string): string {
  const d = valor.replace(/\D/g, "").slice(0, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
}

export default function MeuCarrinhoScreen() {
  const { itens, alterarQuantidade, remover } = useCarrinho();
  const [produtos, setProdutos] = useState<ProdutoAPI[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erroProdutos, setErroProdutos] = useState<string | null>(null);
  const [imagensComErro, setImagensComErro] = useState<Record<number, boolean>>(
    {},
  );
  const [cep, setCep] = useState("");
  const [cepCalculado, setCepCalculado] = useState<string | null>(null);
  const [menuAberto, setMenuAberto] = useState(false);

  useEffect(() => {
    let cancelado = false;

    async function carregarProdutos() {
      try {
        const lista = await obterProdutosAPI(false);
        if (!cancelado) {
          setProdutos(lista);
          setErroProdutos(null);
        }
      } catch (error) {
        if (!cancelado) {
          setErroProdutos(
            error instanceof Error
              ? error.message
              : "Não foi possível carregar os dados atualizados dos produtos.",
          );
        }
      } finally {
        if (!cancelado) {
          setCarregando(false);
        }
      }
    }

    void carregarProdutos();

    return () => {
      cancelado = true;
    };
  }, []);

  const irPara = (rota: string) => {
    setMenuAberto(false);
    router.push(rota as any);
  };

  const { linhas, itensIndisponiveis } = useMemo(() => {
    const encontradas: {
      id: number;
      quantidade: number;
      produto: ProdutoAPI;
    }[] = [];
    const indisponiveis: number[] = [];

    for (const item of itens) {
      const produto = produtos.find((p) => p.id === item.id);
      if (produto) {
        encontradas.push({ ...item, produto });
      } else {
        indisponiveis.push(item.id);
      }
    }

    return { linhas: encontradas, itensIndisponiveis: indisponiveis };
  }, [itens, produtos]);

  const quantidadeTotal = linhas.reduce((soma, l) => soma + l.quantidade, 0);
  const subtotal = linhas.reduce(
    (soma, l) => soma + l.quantidade * Number(l.produto.preco),
    0,
  );

  const handleAlterarQuantidade = async (
    produto: ProdutoAPI,
    novaQuantidade: number,
  ) => {
    const ok = await alterarQuantidade(
      produto.id,
      novaQuantidade,
      produto.estoque,
    );
    if (!ok) {
      Alert.alert(
        "Estoque limitado",
        `Disponível apenas ${produto.estoque} unidade(s) de "${produto.nome}".`,
      );
    }
  };

  const handleCalcularFrete = () => {
    const digitos = cep.replace(/\D/g, "");
    if (digitos.length !== 8) {
      Alert.alert("CEP inválido", "Informe um CEP válido com 8 dígitos.");
      return;
    }
    setCepCalculado(mascararCep(digitos));
    Alert.alert(
      "Frete estimado",
      `Entrega disponível para o CEP ${mascararCep(digitos)}. Valor confirmado no fechamento do pedido.`,
    );
  };

  const handleRemoverIndisponiveis = async () => {
    for (const id of itensIndisponiveis) {
      await remover(id);
    }
  };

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
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.push("/equipamentos" as any)}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={16} color="#7C3AED" />
          <Text style={styles.backText}>Loja</Text>
        </TouchableOpacity>

        <Text style={styles.title}>Meu carrinho</Text>
        <Text style={styles.subtitle}>
          Confira os produtos e as quantidades antes de continuar.
        </Text>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Produtos selecionados</Text>

          {carregando ? (
            <View style={styles.centerLoading}>
              <ActivityIndicator size="small" color="#7C3AED" />
              <Text style={styles.emptySubtitle}>
                Carregando seu carrinho...
              </Text>
            </View>
          ) : erroProdutos && itens.length > 0 ? (
            <View style={styles.warningBox}>
              <Text style={styles.warningTitle}>
                Não foi possível sincronizar o catálogo
              </Text>
              <Text style={styles.warningText}>{erroProdutos}</Text>
            </View>
          ) : linhas.length === 0 && itensIndisponiveis.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyTitle}>Seu carrinho está vazio</Text>
              <Text style={styles.emptySubtitle}>
                Explore a loja RiseFit para adicionar produtos ao seu pedido.
              </Text>
              <TouchableOpacity
                style={styles.primaryButton}
                onPress={() => router.push("/equipamentos" as any)}
                activeOpacity={0.85}
              >
                <Text style={styles.primaryButtonText}>Explorar loja</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              {itensIndisponiveis.length > 0 && (
                <View style={styles.warningBox}>
                  <Text style={styles.warningTitle}>
                    Item(ns) indisponível(is) removido(s) do catálogo
                  </Text>
                  <Text style={styles.warningText}>
                    {itensIndisponiveis.length}{" "}
                    {itensIndisponiveis.length === 1
                      ? "produto salvo não está mais ativo na loja."
                      : "produtos salvos não estão mais ativos na loja."}
                  </Text>
                  <TouchableOpacity
                    onPress={() => void handleRemoverIndisponiveis()}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.warningAction}>
                      Limpar indisponíveis
                    </Text>
                  </TouchableOpacity>
                </View>
              )}

              {linhas.map(({ produto, quantidade }, index) => {
                const urlImagem = resolverUrlImagemMobile(produto.urlImagem);
                const mostrarImagem =
                  Boolean(urlImagem) && !imagensComErro[produto.id];
                const atingiuEstoque = quantidade >= produto.estoque;

                return (
                  <View key={produto.id}>
                    {index > 0 && <View style={styles.divider} />}

                    <View style={styles.productItem}>
                      <View style={styles.productThumbPlaceholder}>
                        {mostrarImagem ? (
                          <Image
                            source={{ uri: urlImagem }}
                            style={styles.productThumbImage}
                            resizeMode="contain"
                            onError={() =>
                              setImagensComErro((prev) => ({
                                ...prev,
                                [produto.id]: true,
                              }))
                            }
                          />
                        ) : (
                          <MaterialCommunityIcons
                            name="package-variant-closed"
                            size={24}
                            color="#6B7280"
                          />
                        )}
                      </View>

                      <View style={styles.productInfo}>
                        <Text style={styles.productName}>{produto.nome}</Text>
                        <Text style={styles.productVariant}>
                          {rotuloCategoriaProduto(produto.categoria)} • Estoque:{" "}
                          {produto.estoque}
                        </Text>
                        <Text style={styles.productPrice}>
                          {formatarMoedaBRL(produto.preco)}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.actionsRow}>
                      <View style={styles.qtyBox}>
                        <TouchableOpacity
                          onPress={() =>
                            void handleAlterarQuantidade(
                              produto,
                              quantidade - 1,
                            )
                          }
                        >
                          <Text style={styles.qtyBtn}>-</Text>
                        </TouchableOpacity>
                        <Text style={styles.qtyValue}>{quantidade}</Text>
                        <TouchableOpacity
                          onPress={() =>
                            void handleAlterarQuantidade(
                              produto,
                              quantidade + 1,
                            )
                          }
                          disabled={atingiuEstoque}
                        >
                          <Text
                            style={[
                              styles.qtyBtn,
                              atingiuEstoque && styles.qtyBtnDisabled,
                            ]}
                          >
                            +
                          </Text>
                        </TouchableOpacity>
                      </View>
                      <TouchableOpacity
                        onPress={() => void remover(produto.id)}
                        activeOpacity={0.7}
                      >
                        <Text style={styles.removeText}>Remover</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </>
          )}

          <TouchableOpacity
            style={styles.continueShopping}
            onPress={() => router.push("/equipamentos" as any)}
            activeOpacity={0.7}
          >
            <Text style={styles.continueShoppingText}>
              Continuar comprando {">"}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Calcular frete</Text>

          <Text style={styles.label}>CEP de entrega</Text>
          <TextInput
            style={styles.input}
            placeholder="00000-000"
            value={cep}
            onChangeText={(texto) => setCep(mascararCep(texto))}
            keyboardType="numeric"
            maxLength={9}
          />

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={handleCalcularFrete}
            activeOpacity={0.85}
          >
            <Text style={styles.primaryButtonText}>Calcular</Text>
          </TouchableOpacity>

          <Text style={styles.helperText}>
            {cepCalculado
              ? `Frete consultado para o CEP ${cepCalculado}.`
              : "Prazo, valor de entrega e confirmação a consultar."}
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Resumo da compra</Text>

          <Text style={styles.label}>
            Produtos ({quantidadeTotal}{" "}
            {quantidadeTotal === 1 ? "item" : "itens"})
          </Text>
          <Text style={styles.valueBold}>{formatarMoedaBRL(subtotal)}</Text>

          <Text style={styles.label}>Frete</Text>
          <Text style={styles.valueBold}>A confirmar</Text>

          <Text style={styles.label}>Subtotal dos produtos</Text>
          <Text style={styles.valueBold}>{formatarMoedaBRL(subtotal)}</Text>

          <Text style={styles.label}>Total com frete</Text>
          <Text style={styles.valueBold}>{formatarMoedaBRL(subtotal)}</Text>

          <Text style={styles.helperText}>
            Compra de produtos da loja RiseFit, separada da assinatura de
            academia.
          </Text>
        </View>

        <TouchableOpacity
          style={[
            styles.primaryButton,
            linhas.length === 0 && styles.primaryButtonDisabled,
          ]}
          onPress={() => router.push("/pagamento" as any)}
          activeOpacity={0.85}
          disabled={linhas.length === 0}
        >
          <Text style={styles.primaryButtonText}>
            Continuar para entrega e pagamento
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Bottom Nav */}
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
  backButton: { flexDirection: "row", alignItems: "center", marginBottom: 12 },
  backText: { color: "#7C3AED", marginLeft: 4, fontWeight: "600" },
  title: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#111827",
    marginBottom: 6,
  },
  subtitle: { fontSize: 13, color: "#6B7280", marginBottom: 18 },
  card: {
    backgroundColor: "#FFF",
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: "bold",
    color: "#111827",
    marginBottom: 14,
  },
  warningBox: {
    backgroundColor: "#FEF3C7",
    borderWidth: 1,
    borderColor: "#FCD34D",
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
  },
  warningTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#92400E",
    marginBottom: 2,
  },
  warningText: {
    fontSize: 12,
    color: "#92400E",
    lineHeight: 17,
  },
  warningAction: {
    fontSize: 12,
    fontWeight: "700",
    color: "#7C3AED",
    marginTop: 6,
  },
  productItem: { flexDirection: "row", alignItems: "flex-start" },
  productThumbPlaceholder: {
    width: 56,
    height: 56,
    borderRadius: 10,
    backgroundColor: "#F3F4F6",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  productInfo: { flex: 1 },
  productName: {
    fontSize: 13,
    fontWeight: "bold",
    color: "#111827",
    lineHeight: 18,
  },
  productVariant: { fontSize: 12, color: "#6B7280", marginTop: 4 },
  productPrice: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#111827",
    marginTop: 4,
  },
  actionsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 12,
  },
  qtyBox: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  qtyBtn: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#374151",
    paddingHorizontal: 8,
  },
  qtyValue: {
    fontSize: 13,
    fontWeight: "600",
    color: "#111827",
    marginHorizontal: 6,
  },
  removeText: { fontSize: 12, color: "#7C3AED", fontWeight: "600" },
  divider: { height: 1, backgroundColor: "#F3F4F6", marginVertical: 14 },
  continueShopping: { marginTop: 14 },
  continueShoppingText: { fontSize: 13, color: "#7C3AED", fontWeight: "600" },
  label: { fontSize: 12, color: "#6B7280", marginTop: 10, marginBottom: 4 },
  valueBold: { fontSize: 14, fontWeight: "bold", color: "#111827" },
  input: {
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: "#111827",
    marginBottom: 12,
  },
  primaryButton: {
    backgroundColor: "#7C3AED",
    paddingVertical: 13,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 4,
  },
  primaryButtonText: { color: "#FFF", fontWeight: "bold", fontSize: 14 },
  helperText: { fontSize: 11, color: "#9CA3AF", marginTop: 10, lineHeight: 15 },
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
  centerLoading: {
    alignItems: "center",
    paddingVertical: 16,
    gap: 8,
  },
  emptyBox: {
    paddingVertical: 10,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 4,
  },
  emptySubtitle: {
    fontSize: 13,
    color: "#6B7280",
  },
  productThumbImage: {
    width: "100%",
    height: "100%",
  },
  qtyBtnDisabled: {
    opacity: 0.35,
  },
  primaryButtonDisabled: {
    opacity: 0.5,
  },
});
