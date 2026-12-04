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
import { Ionicons } from "@expo/vector-icons";
import { BarraInferior } from "../components/BarraInferior";
import {
  criarPedidoAPI,
  obterProdutosAPI,
  type ProdutoAPI,
  type UsuarioDetalhes,
} from "../services/api";
import { formatarMoedaBRL, useCarrinho } from "../services/carrinho";
import { useSessao } from "../services/sessao";

function mascararNumeroCartao(valor: string): string {
  const digitos = valor.replace(/\D/g, "").slice(0, 16);
  return digitos.replace(/(\d{4})(?=\d)/g, "$1 ");
}

function mascararValidadeCartao(valor: string): string {
  const digitos = valor.replace(/\D/g, "").slice(0, 4);
  return digitos.length > 2
    ? `${digitos.slice(0, 2)}/${digitos.slice(2)}`
    : digitos;
}

export default function PagamentoScreen() {
  const { carregando: carregandoSessao, usuario } = useSessao();

  if (carregandoSessao) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingState}>
          <ActivityIndicator size="large" color="#7C3AED" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <FormularioPagamento key={usuario?.id ?? "anonimo"} usuario={usuario} />
  );
}

function FormularioPagamento({ usuario }: { usuario: UsuarioDetalhes | null }) {
  const enderecoPrincipal = usuario?.enderecos?.[0];
  const { itens, limpar } = useCarrinho();
  const [produtos, setProdutos] = useState<ProdutoAPI[]>([]);
  const [carregandoProdutos, setCarregandoProdutos] = useState(true);
  const [enviandoPedido, setEnviandoPedido] = useState(false);
  const [pedidoConcluido, setPedidoConcluido] = useState(false);

  const [nome, setNome] = useState(usuario?.nome ?? "");
  const [cpf, setCpf] = useState(usuario?.cpf ?? "");
  const [email, setEmail] = useState(usuario?.email ?? "");
  const [telefone, setTelefone] = useState(usuario?.telefone ?? "");
  const [cep, setCep] = useState(enderecoPrincipal?.cep ?? "");
  const [endereco, setEndereco] = useState(enderecoPrincipal?.rua ?? "");
  const [numero, setNumero] = useState(enderecoPrincipal?.numero ?? "");
  const [complemento, setComplemento] = useState(
    enderecoPrincipal?.complemento ?? "",
  );
  const [bairro, setBairro] = useState(enderecoPrincipal?.bairro ?? "");
  const [cidade, setCidade] = useState(enderecoPrincipal?.cidade ?? "");
  const [estado, setEstado] = useState(enderecoPrincipal?.estado ?? "SP");
  const [paymentMethod, setPaymentMethod] = useState<
    "Cartão de crédito" | "Pix"
  >("Cartão de crédito");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [agree, setAgree] = useState(false);
  const [menuAberto, setMenuAberto] = useState(false);

  useEffect(() => {
    let cancelado = false;

    async function carregar() {
      try {
        const lista = await obterProdutosAPI(false);
        if (!cancelado) {
          setProdutos(lista);
        }
      } catch {
        // Tratado na finalização caso falhe
      } finally {
        if (!cancelado) {
          setCarregandoProdutos(false);
        }
      }
    }

    void carregar();

    return () => {
      cancelado = true;
    };
  }, []);

  const irPara = (rota: string) => {
    setMenuAberto(false);
    router.push(rota as any);
  };

  const linhas = useMemo(
    () =>
      itens
        .map((item) => ({
          ...item,
          produto: produtos.find((p) => p.id === item.id),
        }))
        .filter(
          (
            linha,
          ): linha is { id: number; quantidade: number; produto: ProdutoAPI } =>
            Boolean(linha.produto),
        ),
    [itens, produtos],
  );

  const quantidadeTotal = linhas.reduce((soma, l) => soma + l.quantidade, 0);
  const subtotal = linhas.reduce(
    (soma, l) => soma + l.quantidade * Number(l.produto.preco),
    0,
  );

  const validarDadosCheckout = (): string | null => {
    if (!nome.trim()) return "Informe o nome completo do comprador.";
    if (!cep.trim() || !endereco.trim() || !numero.trim() || !cidade.trim()) {
      return "Preencha CEP, endereço, número e cidade para entrega.";
    }
    if (paymentMethod === "Cartão de crédito") {
      const digitosCartao = cardNumber.replace(/\D/g, "");
      const digitosValidade = cardExpiry.replace(/\D/g, "");
      const digitosCvv = cardCvv.replace(/\D/g, "");
      if (digitosCartao.length < 13) {
        return "Informe um número de cartão válido.";
      }
      if (digitosValidade.length !== 4) {
        return "Informe a validade do cartão no formato MM/AA.";
      }
      if (digitosCvv.length < 3 || digitosCvv.length > 4) {
        return "Informe o código de segurança (CVV) do cartão.";
      }
    }
    return null;
  };

  const handleConfirmarPagamento = async () => {
    if (pedidoConcluido || enviandoPedido) return;

    if (!usuario?.id) {
      Alert.alert(
        "Faça login para finalizar",
        "Entre na sua conta antes de concluir o pedido na loja.",
        [
          { text: "Cancelar", style: "cancel" },
          {
            text: "Fazer login",
            onPress: () => router.push("/acessesuaconta?modo=login" as any),
          },
        ],
      );
      return;
    }

    if (linhas.length === 0) {
      Alert.alert(
        "Carrinho vazio",
        "Adicione ao menos um produto antes de confirmar o pedido.",
      );
      return;
    }

    const erroValidacao = validarDadosCheckout();
    if (erroValidacao) {
      Alert.alert("Dados incompletos", erroValidacao);
      return;
    }

    if (!agree) {
      Alert.alert(
        "Confirmação necessária",
        "Marque a caixa confirmando os termos antes de finalizar.",
      );
      return;
    }

    try {
      setEnviandoPedido(true);
      const pedido = await criarPedidoAPI({
        usuarioId: usuario.id,
        itens: linhas.map((l) => ({
          produtoId: l.produto.id,
          quantidade: l.quantidade,
        })),
      });

      setPedidoConcluido(true);
      await limpar();

      Alert.alert(
        "Pedido realizado com sucesso!",
        `Seu pedido #${pedido.id} foi registrado na RiseFit e o estoque foi atualizado.`,
        [
          {
            text: "Continuar na loja",
            onPress: () => router.replace("/equipamentos" as any),
          },
        ],
      );
    } catch (error) {
      try {
        const listaAtualizada = await obterProdutosAPI(false);
        setProdutos(listaAtualizada);
      } catch {
        // Ignora erro ao tentar atualizar estoque
      }

      Alert.alert(
        "Erro ao finalizar pedido",
        error instanceof Error
          ? error.message
          : "Não foi possível processar o pedido na loja virtual.",
      );
    } finally {
      setEnviandoPedido(false);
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
          onPress={() => router.push("/meucarrinho" as any)}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={16} color="#7C3AED" />
          <Text style={styles.backText}>Carrinho</Text>
        </TouchableOpacity>

        <Text style={styles.title}>Entrega e pagamento</Text>
        <Text style={styles.subtitle}>
          Preencha os dados para envio e pagamento dos produtos da loja.
        </Text>

        {/* Card 1: Dados do comprador */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Dados do comprador</Text>

          <Text style={styles.label}>Nome completo</Text>
          <TextInput
            style={styles.input}
            placeholder="Digite seu nome completo"
            value={nome}
            onChangeText={setNome}
          />

          <Text style={styles.label}>CPF</Text>
          <TextInput
            style={styles.input}
            placeholder="000.000.000-00"
            value={cpf}
            onChangeText={setCpf}
            keyboardType="numeric"
          />

          <Text style={styles.label}>E-mail</Text>
          <TextInput
            style={styles.input}
            placeholder="voce@exemplo.com"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />

          <Text style={styles.label}>Telefone</Text>
          <TextInput
            style={styles.input}
            placeholder="(11) 99999-9999"
            value={telefone}
            onChangeText={setTelefone}
            keyboardType="phone-pad"
          />
        </View>

        {/* Card 2: Endereço de entrega */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Endereço de entrega</Text>

          <Text style={styles.label}>CEP</Text>
          <TextInput
            style={styles.input}
            placeholder="00000-000"
            value={cep}
            onChangeText={setCep}
            keyboardType="numeric"
          />

          <Text style={styles.label}>Endereço</Text>
          <TextInput
            style={styles.input}
            placeholder="Rua, avenida..."
            value={endereco}
            onChangeText={setEndereco}
          />

          <Text style={styles.label}>Número</Text>
          <TextInput
            style={styles.input}
            placeholder="123"
            value={numero}
            onChangeText={setNumero}
            keyboardType="numeric"
          />

          <Text style={styles.label}>Complemento</Text>
          <TextInput
            style={styles.input}
            placeholder="Apto, bloco..."
            value={complemento}
            onChangeText={setComplemento}
          />

          <Text style={styles.label}>Bairro</Text>
          <TextInput
            style={styles.input}
            placeholder="Bairro"
            value={bairro}
            onChangeText={setBairro}
          />

          <Text style={styles.label}>Cidade</Text>
          <TextInput
            style={styles.input}
            placeholder="Cidade"
            value={cidade}
            onChangeText={setCidade}
          />

          <Text style={styles.label}>Estado</Text>
          <TextInput
            style={styles.input}
            placeholder="SP"
            value={estado}
            onChangeText={setEstado}
            maxLength={2}
            autoCapitalize="characters"
          />
        </View>

        {/* Card 3: Forma de pagamento */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Forma de pagamento</Text>

          <View style={styles.rowGap}>
            <TouchableOpacity
              style={[
                styles.methodOption,
                paymentMethod === "Cartão de crédito" &&
                  styles.methodOptionSelected,
              ]}
              onPress={() => setPaymentMethod("Cartão de crédito")}
              activeOpacity={0.8}
            >
              <Text style={styles.methodOptionText}>Cartão de crédito</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.methodOption,
                paymentMethod === "Pix" && styles.methodOptionSelected,
              ]}
              onPress={() => setPaymentMethod("Pix")}
              activeOpacity={0.8}
            >
              <Text style={styles.methodOptionText}>Pix</Text>
            </TouchableOpacity>
          </View>

          {paymentMethod === "Cartão de crédito" ? (
            <>
              <Text style={styles.label}>Número do cartão</Text>
              <TextInput
                style={styles.input}
                placeholder="0000 0000 0000 0000"
                value={cardNumber}
                onChangeText={(texto) =>
                  setCardNumber(mascararNumeroCartao(texto))
                }
                keyboardType="numeric"
                maxLength={19}
              />

              <Text style={styles.label}>Validade</Text>
              <TextInput
                style={styles.input}
                placeholder="MM/AA"
                value={cardExpiry}
                onChangeText={(texto) =>
                  setCardExpiry(mascararValidadeCartao(texto))
                }
                keyboardType="numeric"
                maxLength={5}
              />

              <Text style={styles.label}>Código de segurança</Text>
              <TextInput
                style={styles.input}
                placeholder="CVV"
                value={cardCvv}
                onChangeText={(texto) =>
                  setCardCvv(texto.replace(/\D/g, "").slice(0, 4))
                }
                keyboardType="numeric"
                maxLength={4}
              />
            </>
          ) : (
            <View style={styles.pixBox}>
              <Text style={styles.pixTitle}>Pagamento instantâneo via Pix</Text>
              <Text style={styles.pixDesc}>
                O código Pix será gerado na confirmação do pedido.
              </Text>
            </View>
          )}
        </View>

        {/* Card 4: Resumo do pedido */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Resumo do pedido</Text>

          {carregandoProdutos ? (
            <ActivityIndicator size="small" color="#7C3AED" />
          ) : (
            <>
              <Text style={styles.label}>
                Produtos ({quantidadeTotal}{" "}
                {quantidadeTotal === 1 ? "item" : "itens"})
              </Text>
              <Text style={styles.valueBold}>{formatarMoedaBRL(subtotal)}</Text>

              <Text style={styles.label}>Frete</Text>
              <Text style={styles.valueBold}>A confirmar</Text>

              <Text style={styles.label}>Total</Text>
              <Text style={styles.valueBold}>{formatarMoedaBRL(subtotal)}</Text>
            </>
          )}

          <Text style={styles.helperText}>
            Compra de produtos da loja RiseFit, separada da assinatura de
            academia.
          </Text>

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
              Revisei os itens e os dados de entrega informados
            </Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={[
            styles.primaryButton,
            (enviandoPedido || (!pedidoConcluido && linhas.length === 0)) &&
              styles.primaryButtonDisabled,
          ]}
          onPress={() => void handleConfirmarPagamento()}
          activeOpacity={0.85}
          disabled={enviandoPedido || (!pedidoConcluido && linhas.length === 0)}
        >
          {enviandoPedido ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Text style={styles.primaryButtonText}>
              {pedidoConcluido ? "Pedido registrado ✓" : "Confirmar pagamento"}
            </Text>
          )}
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
  },
  rowGap: { flexDirection: "row", gap: 10, marginBottom: 12 },
  methodOption: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
  },
  methodOptionSelected: {
    borderColor: "#7C3AED",
    backgroundColor: "#F5F3FF",
  },
  methodOptionText: { fontSize: 13, fontWeight: "600", color: "#111827" },
  pixBox: {
    backgroundColor: "#F9FAFB",
    borderRadius: 10,
    padding: 14,
    marginTop: 4,
  },
  pixTitle: {
    fontSize: 13,
    fontWeight: "bold",
    color: "#111827",
    marginBottom: 4,
  },
  pixDesc: { fontSize: 12, color: "#6B7280" },
  helperText: { fontSize: 11, color: "#9CA3AF", marginTop: 10, lineHeight: 15 },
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
    marginTop: 4,
  },
  primaryButtonText: { color: "#FFF", fontWeight: "bold", fontSize: 15 },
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
  loadingState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryButtonDisabled: {
    opacity: 0.6,
  },
});
