import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useSyncExternalStore } from 'react';
import type { UsuarioDetalhes } from './api';

const CHAVE_USUARIO = '@risefit:usuario';
const CHAVE_TOKEN = '@risefit:token';

export interface SessaoState {
  carregando: boolean;
  usuario: UsuarioDetalhes | null;
  token: string | null;
}

let estadoAtual: SessaoState = {
  carregando: true,
  usuario: null,
  token: null,
};

let hidratado = false;
let promessaHidratacao: Promise<SessaoState> | null = null;
const ouvintes = new Set<(estado: SessaoState) => void>();

function notificarOuvintes() {
  for (const ouvinte of ouvintes) {
    ouvinte(estadoAtual);
  }
}

export async function carregarSessao(): Promise<SessaoState> {
  if (hidratado) {
    return estadoAtual;
  }

  if (promessaHidratacao) {
    return promessaHidratacao;
  }

  promessaHidratacao = (async () => {
    try {
      const [[, usuarioJson], [, token]] = await AsyncStorage.multiGet([
        CHAVE_USUARIO,
        CHAVE_TOKEN,
      ]);

      let usuario: UsuarioDetalhes | null = null;
      if (usuarioJson) {
        try {
          const parsed = JSON.parse(usuarioJson) as UsuarioDetalhes;
          if (parsed && typeof parsed.id === 'number') {
            usuario = parsed;
          }
        } catch {
          usuario = null;
        }
      }

      estadoAtual = {
        carregando: false,
        usuario,
        token: usuario ? token : null,
      };
    } catch {
      estadoAtual = {
        carregando: false,
        usuario: null,
        token: null,
      };
    } finally {
      hidratado = true;
      promessaHidratacao = null;
      notificarOuvintes();
    }

    return estadoAtual;
  })();

  return promessaHidratacao;
}

export async function salvarSessao(
  usuario: UsuarioDetalhes,
  token?: string | null,
): Promise<void> {
  const tokenFinal = token ?? estadoAtual.token ?? null;
  const pares: [string, string][] = [[CHAVE_USUARIO, JSON.stringify(usuario)]];

  if (tokenFinal) {
    pares.push([CHAVE_TOKEN, tokenFinal]);
    await AsyncStorage.multiSet(pares);
  } else {
    await AsyncStorage.setItem(CHAVE_USUARIO, JSON.stringify(usuario));
    await AsyncStorage.removeItem(CHAVE_TOKEN);
  }

  hidratado = true;
  estadoAtual = {
    carregando: false,
    usuario,
    token: tokenFinal,
  };
  notificarOuvintes();
}

export async function atualizarUsuarioSessao(
  usuario: UsuarioDetalhes,
): Promise<void> {
  await salvarSessao(usuario, estadoAtual.token);
}

export async function limparSessao(): Promise<void> {
  await AsyncStorage.multiRemove([CHAVE_USUARIO, CHAVE_TOKEN]);
  hidratado = true;
  estadoAtual = {
    carregando: false,
    usuario: null,
    token: null,
  };
  notificarOuvintes();
}

export function obterSessaoAtual(): SessaoState {
  return estadoAtual;
}

function subscreverSessao(ouvinte: () => void) {
  ouvintes.add(ouvinte);
  return () => {
    ouvintes.delete(ouvinte);
  };
}

export function useSessao(): SessaoState {
  const sessao = useSyncExternalStore(
    subscreverSessao,
    obterSessaoAtual,
    obterSessaoAtual,
  );

  useEffect(() => {
    if (!hidratado) {
      void carregarSessao();
    }
  }, []);

  return sessao;
}
