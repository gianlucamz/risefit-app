import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useSyncExternalStore } from 'react';
import type { CategoriaProdutoAPI } from './api';

const CHAVE_CARRINHO = '@risefit:carrinho';

const formatadorBRL = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

export interface ItemCarrinho {
  id: number;
  quantidade: number;
}

export const CATEGORIAS_LOJA: {
  id: CategoriaProdutoAPI;
  rotulo: string;
}[] = [
    { id: 'ROUPAS', rotulo: 'Roupas' },
    { id: 'SUPLEMENTOS', rotulo: 'Suplementos' },
    { id: 'ACESSORIOS', rotulo: 'Acessórios' },
    { id: 'CALCADOS', rotulo: 'Calçados' },
    { id: 'BOLSAS_E_MOCHILAS', rotulo: 'Bolsas e mochilas' },
  ];

export function formatarMoedaBRL(valor: string | number): string {
  const numero = Number(valor);
  return formatadorBRL.format(Number.isFinite(numero) ? numero : 0);
}

export function rotuloCategoriaProduto(categoria?: string | null): string {
  if (!categoria) return 'Loja RiseFit';
  const normalizada = categoria.trim().toUpperCase();
  return (
    CATEGORIAS_LOJA.find((c) => c.id === normalizada)?.rotulo ?? categoria
  );
}

let itensAtuais: ItemCarrinho[] = [];
let hidratado = false;
let promessaHidratacao: Promise<ItemCarrinho[]> | null = null;
const ouvintes = new Set<() => void>();

function notificarOuvintes() {
  for (const ouvinte of ouvintes) {
    ouvinte();
  }
}

function subscreverCarrinho(ouvinte: () => void) {
  ouvintes.add(ouvinte);
  return () => {
    ouvintes.delete(ouvinte);
  };
}

function obterSnapshotCarrinho(): ItemCarrinho[] {
  return itensAtuais;
}

export async function carregarCarrinho(): Promise<ItemCarrinho[]> {
  if (hidratado) return itensAtuais;
  if (promessaHidratacao) return promessaHidratacao;

  promessaHidratacao = (async () => {
    try {
      const json = await AsyncStorage.getItem(CHAVE_CARRINHO);
      if (json) {
        const parsed: unknown = JSON.parse(json);
        if (Array.isArray(parsed)) {
          itensAtuais = parsed.filter(
            (item): item is ItemCarrinho =>
              typeof item?.id === 'number' &&
              Number.isInteger(item.id) &&
              item.id > 0 &&
              typeof item?.quantidade === 'number' &&
              Number.isInteger(item.quantidade) &&
              item.quantidade > 0,
          );
        }
      }
    } catch {
      itensAtuais = [];
    } finally {
      hidratado = true;
      promessaHidratacao = null;
      notificarOuvintes();
    }
    return itensAtuais;
  })();

  return promessaHidratacao;
}

async function persistirCarrinho(novosItens: ItemCarrinho[]) {
  itensAtuais = novosItens;
  hidratado = true;
  notificarOuvintes();
  try {
    await AsyncStorage.setItem(CHAVE_CARRINHO, JSON.stringify(novosItens));
  } catch {
    // Mantém em memória caso o armazenamento falhe
  }
}

export async function adicionarAoCarrinho(
  produtoId: number,
  estoqueDisponivel?: number,
): Promise<boolean> {
  await carregarCarrinho();
  const existente = itensAtuais.find((i) => i.id === produtoId);
  const proximaQtd = (existente?.quantidade ?? 0) + 1;

  if (
    typeof estoqueDisponivel === 'number' &&
    proximaQtd > estoqueDisponivel
  ) {
    return false;
  }

  const novos = existente
    ? itensAtuais.map((i) =>
      i.id === produtoId ? { ...i, quantidade: proximaQtd } : i,
    )
    : [...itensAtuais, { id: produtoId, quantidade: 1 }];

  await persistirCarrinho(novos);
  return true;
}

export async function alterarQuantidadeCarrinho(
  produtoId: number,
  quantidade: number,
  estoqueDisponivel?: number,
): Promise<boolean> {
  await carregarCarrinho();
  if (quantidade <= 0) {
    await removerDoCarrinho(produtoId);
    return true;
  }

  if (
    typeof estoqueDisponivel === 'number' &&
    quantidade > estoqueDisponivel
  ) {
    return false;
  }

  const novos = itensAtuais.map((i) =>
    i.id === produtoId ? { ...i, quantidade } : i,
  );
  await persistirCarrinho(novos);
  return true;
}

export async function removerDoCarrinho(produtoId: number): Promise<void> {
  await carregarCarrinho();
  await persistirCarrinho(itensAtuais.filter((i) => i.id !== produtoId));
}

export async function limparCarrinho(): Promise<void> {
  await persistirCarrinho([]);
}

export function useCarrinho() {
  const itens = useSyncExternalStore(
    subscreverCarrinho,
    obterSnapshotCarrinho,
    obterSnapshotCarrinho,
  );

  useEffect(() => {
    if (!hidratado) {
      void carregarCarrinho();
    }
  }, []);

  const totalItens = itens.reduce((soma, item) => soma + item.quantidade, 0);

  return {
    itens,
    totalItens,
    adicionar: adicionarAoCarrinho,
    alterarQuantidade: alterarQuantidadeCarrinho,
    remover: removerDoCarrinho,
    limpar: limparCarrinho,
  };
}