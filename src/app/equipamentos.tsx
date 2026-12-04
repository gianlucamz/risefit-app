import React, { useEffect, useMemo, useState } from 'react';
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
import { router } from 'expo-router';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { BarraInferior } from '../components/BarraInferior';
import {
  obterProdutosAPI,
  resolverUrlImagemMobile,
  type CategoriaProdutoAPI,
  type ProdutoAPI,
} from '../services/api';
import {
  CATEGORIAS_LOJA,
  formatarMoedaBRL,
  rotuloCategoriaProduto,
  useCarrinho,
} from '../services/carrinho';

const EXPLORE_LINKS = ['Mais vendidos', 'Novidades na RiseFit', 'Produtos em Alta'];
const SETTINGS_LINKS = ['Faça seu login', 'Contato', 'Minha conta'];

function normalizarTexto(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export default function StoreScreen() {
  const [produtos, setProdutos] = useState<ProdutoAPI[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoriaSelecionada, setCategoriaSelecionada] =
    useState<CategoriaProdutoAPI | null>(null);
  const [produtoDetalhe, setProdutoDetalhe] = useState<ProdutoAPI | null>(null);
  const [imagensComErro, setImagensComErro] = useState<Record<number, boolean>>(
    {},
  );
  const [menuAberto, setMenuAberto] = useState(false);
  const { totalItens, adicionar } = useCarrinho();

  useEffect(() => {
    let cancelado = false;

    async function carregarProdutos() {
      try {
        const lista = await obterProdutosAPI(false);
        if (!cancelado) {
          setProdutos([...lista].sort((a, b) => b.id - a.id));
          setErro(null);
        }
      } catch (error) {
        if (!cancelado) {
          setErro(
            error instanceof Error
              ? error.message
              : 'Não foi possível carregar os produtos da loja.',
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

  const filteredProducts = useMemo(() => {
    const q = normalizarTexto(searchQuery.trim());
    return produtos.filter((item) => {
      const catItem = item.categoria?.trim().toUpperCase();
      if (categoriaSelecionada && catItem !== categoriaSelecionada) {
        return false;
      }
      if (!q) return true;
      return (
        normalizarTexto(item.nome).includes(q) ||
        (item.descricao ? normalizarTexto(item.descricao).includes(q) : false)
      );
    });
  }, [produtos, searchQuery, categoriaSelecionada]);

  const handleAdicionarAoCarrinho = async (produto: ProdutoAPI) => {
    if (produto.estoque <= 0) {
      Alert.alert('Produto esgotado', 'Este item está sem estoque no momento.');
      return;
    }

    const adicionado = await adicionar(produto.id, produto.estoque);
    if (!adicionado) {
      Alert.alert(
        'Limite de estoque',
        `Você já atingiu a quantidade máxima disponível (${produto.estoque} un.) deste produto no carrinho.`,
      );
      return;
    }

    Alert.alert(
      'Adicionado ao carrinho',
      `${produto.nome} foi adicionado ao seu carrinho.`,
      [
        { text: 'Continuar', style: 'cancel' },
        { text: 'Ver carrinho', onPress: () => router.push('/meucarrinho' as any) },
      ],
    );
  };

  const handleSettingsLink = (label: string) => {
    setMenuAberto(false);
    if (label === 'Faça seu login') {
      router.push('/acessesuaconta' as any);
    } else if (label === 'Contato') {
      router.push('/ajuda' as any);
    } else if (label === 'Minha conta') {
      router.push('/assinatura' as any);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />

      {/* Top Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.push('/' as any)} activeOpacity={0.8}>
          <Image
            source={require('../../assets/risetoper.png')}
            style={styles.topLogo}
            resizeMode="contain"
          />
        </TouchableOpacity>

        <View style={styles.topActions}>
          <TouchableOpacity
            style={styles.cartButton}
            onPress={() => router.push('/meucarrinho' as any)}
            activeOpacity={0.7}
          >
            <Feather name="shopping-cart" size={21} color="#ffffff" />
            {totalItens > 0 && (
              <View style={styles.cartBadge}>
                <Text style={styles.cartBadgeText}>{totalItens}</Text>
              </View>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuButton}
            onPress={() => setMenuAberto(true)}
            activeOpacity={0.7}
          >
            <Feather name="menu" size={24} color="#ffffff" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={styles.storeScroll}
        contentContainerStyle={styles.storeContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.heroTitle}>EQUIPAMENTOS E SUPLEMENTOS</Text>
        <Text style={styles.heroSubtitle}>
          Tudo o que você precisa para potencializar seus treinos e alcançar seus
          objetivos com qualidade e confiança
        </Text>

        <View style={styles.searchBox}>
          <Feather
            name="search"
            size={16}
            color="#374151"
            style={styles.searchIcon}
          />
          <TextInput
            style={styles.searchInput}
            placeholder="BUSQUE NA RISEFIT..."
            placeholderTextColor="#9ca3af"
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCapitalize="none"
          />
        </View>

        {/* Filtro de Categorias */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoriesRow}
        >
          <TouchableOpacity
            style={[
              styles.categoryChip,
              categoriaSelecionada === null && styles.categoryChipActive,
            ]}
            onPress={() => setCategoriaSelecionada(null)}
            activeOpacity={0.75}
          >
            <Text
              style={[
                styles.categoryChipText,
                categoriaSelecionada === null && styles.categoryChipTextActive,
              ]}
            >
              Todos
            </Text>
          </TouchableOpacity>
          {CATEGORIAS_LOJA.map((cat) => {
            const ativa = categoriaSelecionada === cat.id;
            return (
              <TouchableOpacity
                key={cat.id}
                style={[styles.categoryChip, ativa && styles.categoryChipActive]}
                onPress={() => setCategoriaSelecionada(cat.id)}
                activeOpacity={0.75}
              >
                <Text
                  style={[
                    styles.categoryChipText,
                    ativa && styles.categoryChipTextActive,
                  ]}
                >
                  {cat.rotulo}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <Text style={styles.sectionTitle}>
          {categoriaSelecionada
            ? rotuloCategoriaProduto(categoriaSelecionada)
            : 'Catálogo RiseFit'}
        </Text>

        {carregando ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color="#7c3aed" />
            <Text style={styles.statusText}>Carregando produtos...</Text>
          </View>
        ) : erro ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{erro}</Text>
          </View>
        ) : filteredProducts.length === 0 ? (
          <View style={styles.centerBox}>
            <Text style={styles.statusText}>
              Nenhum produto encontrado para o filtro selecionado.
            </Text>
          </View>
        ) : (
          <View style={styles.productsRow}>
            {filteredProducts.map((product) => {
              const urlImagem = resolverUrlImagemMobile(product.urlImagem);
              const mostrarImagem =
                Boolean(urlImagem) && !imagensComErro[product.id];
              const esgotado = product.estoque <= 0;

              return (
                <TouchableOpacity
                  key={product.id}
                  style={styles.productCard}
                  onPress={() => setProdutoDetalhe(product)}
                  activeOpacity={0.85}
                >
                  <View style={styles.productImageBox}>
                    {mostrarImagem ? (
                      <Image
                        source={{ uri: urlImagem }}
                        style={styles.productImage}
                        resizeMode="contain"
                        onError={() =>
                          setImagensComErro((prev) => ({
                            ...prev,
                            [product.id]: true,
                          }))
                        }
                      />
                    ) : (
                      <View style={styles.productImagePlaceholder}>
                        <MaterialCommunityIcons
                          name="image-outline"
                          size={24}
                          color="#9ca3af"
                        />
                      </View>
                    )}
                  </View>

                  <Text style={styles.productCategory} numberOfLines={1}>
                    {rotuloCategoriaProduto(product.categoria)}
                  </Text>
                  <Text style={styles.productTitle} numberOfLines={2}>
                    {product.nome}
                  </Text>
                  <Text style={styles.productPrice}>
                    {formatarMoedaBRL(product.preco)}
                  </Text>
                  <Text
                    style={[
                      styles.stockText,
                      esgotado && styles.stockOutText,
                    ]}
                  >
                    {esgotado
                      ? 'Esgotado'
                      : `${product.estoque} em estoque`}
                  </Text>

                  <TouchableOpacity
                    style={[
                      styles.addButton,
                      esgotado && styles.addButtonDisabled,
                    ]}
                    onPress={() => void handleAdicionarAoCarrinho(product)}
                    disabled={esgotado}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.addButtonText}>
                      {esgotado ? 'Indisponível' : '+ Carrinho'}
                    </Text>
                  </TouchableOpacity>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Bottom Navigation Bar */}
      <BarraInferior />

      {/* Modal Detalhes do Produto */}
      <Modal
        visible={Boolean(produtoDetalhe)}
        animationType="slide"
        transparent
        onRequestClose={() => setProdutoDetalhe(null)}
      >
        <View style={styles.detailOverlay}>
          <View style={styles.detailCard}>
            <View style={styles.detailHeader}>
              <Text style={styles.detailCategory}>
                {rotuloCategoriaProduto(produtoDetalhe?.categoria)}
              </Text>
              <TouchableOpacity
                onPress={() => setProdutoDetalhe(null)}
                activeOpacity={0.7}
              >
                <Feather name="x" size={22} color="#111827" />
              </TouchableOpacity>
            </View>

            {produtoDetalhe && (
              <ScrollView showsVerticalScrollIndicator={false}>
                <View style={styles.detailImageBox}>
                  {resolverUrlImagemMobile(produtoDetalhe.urlImagem) &&
                  !imagensComErro[produtoDetalhe.id] ? (
                    <Image
                      source={{
                        uri: resolverUrlImagemMobile(produtoDetalhe.urlImagem),
                      }}
                      style={styles.detailImage}
                      resizeMode="contain"
                    />
                  ) : (
                    <MaterialCommunityIcons
                      name="image-outline"
                      size={44}
                      color="#9ca3af"
                    />
                  )}
                </View>

                <Text style={styles.detailTitle}>{produtoDetalhe.nome}</Text>
                <Text style={styles.detailPrice}>
                  {formatarMoedaBRL(produtoDetalhe.preco)}
                </Text>
                <Text style={styles.detailStock}>
                  {produtoDetalhe.estoque <= 0
                    ? 'Produto sem estoque no momento'
                    : `Disponível: ${produtoDetalhe.estoque} unidade(s)`}
                </Text>

                {produtoDetalhe.descricao && (
                  <Text style={styles.detailDescription}>
                    {produtoDetalhe.descricao}
                  </Text>
                )}

                <TouchableOpacity
                  style={[
                    styles.detailAddButton,
                    produtoDetalhe.estoque <= 0 && styles.addButtonDisabled,
                  ]}
                  onPress={() => {
                    const selecionado = produtoDetalhe;
                    setProdutoDetalhe(null);
                    void handleAdicionarAoCarrinho(selecionado);
                  }}
                  disabled={produtoDetalhe.estoque <= 0}
                  activeOpacity={0.85}
                >
                  <Text style={styles.detailAddButtonText}>
                    {produtoDetalhe.estoque <= 0
                      ? 'Produto esgotado'
                      : 'Adicionar ao carrinho'}
                  </Text>
                </TouchableOpacity>
              </ScrollView>
            )}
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
              {/* Explorar */}
              <View style={styles.drawerSection}>
                <Text style={styles.drawerSectionTitle}>Explorar</Text>
                {EXPLORE_LINKS.map((item) => (
                  <TouchableOpacity
                    key={item}
                    style={styles.drawerLink}
                    onPress={() => {
                      setMenuAberto(false);
                      setCategoriaSelecionada(null);
                    }}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.drawerLinkText}>{item}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.drawerDivider} />

              {/* Categorias */}
              <View style={styles.drawerSection}>
                <Text style={styles.drawerSectionTitle}>Categorias</Text>
                {CATEGORIAS_LOJA.map((cat) => (
                  <TouchableOpacity
                    key={cat.id}
                    style={styles.drawerLink}
                    onPress={() => {
                      setMenuAberto(false);
                      setCategoriaSelecionada(cat.id);
                    }}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.drawerLinkText}>{cat.rotulo}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.drawerDivider} />

              {/* Configurações */}
              <View style={styles.drawerSection}>
                <Text style={styles.drawerSectionTitle}>Configurações</Text>
                {SETTINGS_LINKS.map((item) => (
                  <TouchableOpacity
                    key={item}
                    style={styles.drawerLink}
                    onPress={() => handleSettingsLink(item)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.drawerLinkText}>{item}</Text>
                  </TouchableOpacity>
                ))}
                <TouchableOpacity
                  style={styles.drawerLink}
                  onPress={() => irPara('/meucarrinho')}
                  activeOpacity={0.7}
                >
                  <Text style={styles.drawerLinkText}>Meu carrinho</Text>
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
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  cartButton: {
    padding: 4,
    position: 'relative',
  },
  cartBadge: {
    position: 'absolute',
    top: -2,
    right: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#7c3aed',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  cartBadgeText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '700',
  },
  menuButton: {
    padding: 4,
  },
  storeScroll: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  storeContent: {
    paddingHorizontal: 18,
    paddingTop: 22,
    paddingBottom: 28,
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 8,
    letterSpacing: 0.2,
  },
  heroSubtitle: {
    fontSize: 13,
    color: '#4b5563',
    lineHeight: 19,
    marginBottom: 18,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 10,
    paddingHorizontal: 12,
    marginBottom: 14,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 12,
    fontWeight: '600',
    color: '#111827',
    letterSpacing: 0.5,
  },
  categoriesRow: {
    gap: 8,
    paddingBottom: 16,
  },
  categoryChip: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  categoryChipActive: {
    backgroundColor: '#7c3aed',
    borderColor: '#7c3aed',
  },
  categoryChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
  },
  categoryChipTextActive: {
    color: '#ffffff',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 14,
  },
  centerBox: {
    paddingVertical: 36,
    alignItems: 'center',
    gap: 10,
  },
  statusText: {
    fontSize: 13,
    color: '#6b7280',
    textAlign: 'center',
  },
  errorBox: {
    backgroundColor: '#fee2e2',
    borderRadius: 10,
    padding: 14,
  },
  errorText: {
    fontSize: 13,
    color: '#b91c1c',
  },
  productsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
  },
  productCard: {
    width: '48%',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 12,
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  productImageBox: {
    height: 96,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  productImage: {
    width: '100%',
    height: '100%',
  },
  productImagePlaceholder: {
    width: 64,
    height: 64,
    borderRadius: 8,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  productCategory: {
    fontSize: 10,
    fontWeight: '600',
    color: '#7c3aed',
    marginBottom: 2,
  },
  productTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#111827',
    lineHeight: 16,
    marginBottom: 6,
  },
  productPrice: {
    fontSize: 14,
    fontWeight: '800',
    color: '#111827',
  },
  stockText: {
    fontSize: 10,
    color: '#6b7280',
    marginTop: 2,
    marginBottom: 8,
  },
  stockOutText: {
    color: '#dc2626',
    fontWeight: '600',
  },
  addButton: {
    backgroundColor: '#7c3aed',
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: 'center',
  },
  addButtonDisabled: {
    backgroundColor: '#9ca3af',
  },
  addButtonText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  detailOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'flex-end',
  },
  detailCard: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '82%',
  },
  detailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  detailCategory: {
    fontSize: 12,
    fontWeight: '700',
    color: '#7c3aed',
  },
  detailImageBox: {
    height: 160,
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
    padding: 10,
  },
  detailImage: {
    width: '100%',
    height: '100%',
  },
  detailTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 6,
  },
  detailPrice: {
    fontSize: 20,
    fontWeight: '800',
    color: '#7c3aed',
    marginBottom: 4,
  },
  detailStock: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 12,
  },
  detailDescription: {
    fontSize: 13,
    color: '#4b5563',
    lineHeight: 19,
    marginBottom: 18,
  },
  detailAddButton: {
    backgroundColor: '#7c3aed',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  detailAddButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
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
  drawerDivider: {
    height: 1,
    backgroundColor: '#D1D5DB',
    width: '100%',
  },
});
