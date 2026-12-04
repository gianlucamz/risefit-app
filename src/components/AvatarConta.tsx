import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import {
  atualizarUsuarioAPI,
  resolverUrlImagemMobile,
  type UsuarioDetalhes,
} from "../services/api";
import { atualizarUsuarioSessao } from "../services/sessao";

interface AvatarContaProps {
  usuario: UsuarioDetalhes;
  tamanho?: number;
}

export function AvatarConta({ usuario, tamanho = 72 }: AvatarContaProps) {
  const [urlComErro, setUrlComErro] = useState<string | null>(null);
  const [enviandoFoto, setEnviandoFoto] = useState(false);

  const urlResolvida = resolverUrlImagemMobile(usuario.urlFoto);
  const mostrarImagem = Boolean(urlResolvida) && urlComErro !== urlResolvida;
  const possuiFotoCadastrada = Boolean(
    usuario.urlFoto && usuario.urlFoto.trim(),
  );
  const inicial = (usuario.nome?.trim().charAt(0) || "A").toUpperCase();

  const salvarFotoAPI = async (novaUrlFoto: string | null) => {
    try {
      setEnviandoFoto(true);
      const atualizado = await atualizarUsuarioAPI(usuario.id, {
        urlFoto: novaUrlFoto,
      });
      await atualizarUsuarioSessao(atualizado);
      setUrlComErro(null);
    } catch (error) {
      Alert.alert(
        "Erro ao atualizar foto",
        error instanceof Error
          ? error.message
          : "Não foi possível salvar sua foto de perfil.",
      );
    } finally {
      setEnviandoFoto(false);
    }
  };

  const processarResultadoPicker = async (
    result: ImagePicker.ImagePickerResult,
  ) => {
    if (result.canceled || !result.assets || result.assets.length === 0) {
      return;
    }

    const asset = result.assets[0];
    if (!asset.base64) {
      Alert.alert(
        "Imagem indisponível",
        "Não foi possível ler os dados da imagem selecionada.",
      );
      return;
    }

    const mimeType =
      asset.mimeType && asset.mimeType.startsWith("image/")
        ? asset.mimeType
        : "image/jpeg";
    const dataUrl = `data:${mimeType};base64,${asset.base64}`;

    if (dataUrl.length > 9_500_000) {
      Alert.alert(
        "Imagem muito grande",
        "Escolha uma imagem menor para enviar como foto de perfil.",
      );
      return;
    }

    await salvarFotoAPI(dataUrl);
  };

  const abrirGaleria = async () => {
    try {
      const permissao = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permissao.granted) {
        Alert.alert(
          "Permissão necessária",
          "Permita o acesso à galeria nas configurações do dispositivo para escolher sua foto.",
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.65,
        base64: true,
      });

      await processarResultadoPicker(result);
    } catch (error) {
      Alert.alert(
        "Erro ao acessar galeria",
        error instanceof Error
          ? error.message
          : "Não foi possível abrir a galeria de imagens.",
      );
    }
  };

  const abrirCamera = async () => {
    try {
      const permissao = await ImagePicker.requestCameraPermissionsAsync();
      if (!permissao.granted) {
        Alert.alert(
          "Permissão necessária",
          "Permita o acesso à câmera nas configurações do dispositivo para tirar uma foto.",
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.65,
        base64: true,
      });

      await processarResultadoPicker(result);
    } catch (error) {
      Alert.alert(
        "Erro ao acessar câmera",
        error instanceof Error
          ? error.message
          : "Não foi possível abrir a câmera do dispositivo.",
      );
    }
  };

  const abrirOpcoesFoto = () => {
    if (enviandoFoto) return;

    const opcoes: {
      text: string;
      style?: "default" | "cancel" | "destructive";
      onPress?: () => void;
    }[] = [
      {
        text: "Escolher da galeria",
        onPress: () => {
          void abrirGaleria();
        },
      },
      {
        text: "Tirar foto",
        onPress: () => {
          void abrirCamera();
        },
      },
    ];

    if (possuiFotoCadastrada) {
      opcoes.push({
        text: "Remover foto",
        style: "destructive",
        onPress: () => {
          void salvarFotoAPI(null);
        },
      });
    }

    opcoes.push({ text: "Cancelar", style: "cancel" });

    Alert.alert(
      "Foto de perfil",
      "Escolha como deseja atualizar sua foto:",
      opcoes,
    );
  };

  const raio = tamanho / 2;

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={[
          styles.avatarWrapper,
          { width: tamanho, height: tamanho, borderRadius: raio },
        ]}
        onPress={abrirOpcoesFoto}
        activeOpacity={0.8}
        disabled={enviandoFoto}
      >
        {mostrarImagem ? (
          <Image
            source={{ uri: urlResolvida }}
            style={{ width: tamanho, height: tamanho, borderRadius: raio }}
            onError={() => setUrlComErro(urlResolvida)}
          />
        ) : (
          <View
            style={[
              styles.fallbackCircle,
              { width: tamanho, height: tamanho, borderRadius: raio },
            ]}
          >
            <Text
              style={[
                styles.inicialText,
                { fontSize: Math.round(tamanho * 0.4) },
              ]}
            >
              {inicial}
            </Text>
          </View>
        )}

        <View style={styles.cameraBadge}>
          {enviandoFoto ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Ionicons name="camera" size={14} color="#FFFFFF" />
          )}
        </View>
      </TouchableOpacity>

      <View style={styles.infoColumn}>
        <Text style={styles.nomeText} numberOfLines={1}>
          {usuario.nome}
        </Text>
        <TouchableOpacity
          onPress={abrirOpcoesFoto}
          activeOpacity={0.7}
          disabled={enviandoFoto}
        >
          <Text style={styles.alterarFotoText}>
            {enviandoFoto ? "Salvando foto..." : "Alterar foto de perfil"}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginBottom: 14,
  },
  avatarWrapper: {
    position: "relative",
  },
  fallbackCircle: {
    backgroundColor: "#7C3AED",
    alignItems: "center",
    justifyContent: "center",
  },
  inicialText: {
    color: "#FFFFFF",
    fontWeight: "800",
  },
  cameraBadge: {
    position: "absolute",
    right: -2,
    bottom: -2,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#7C3AED",
    borderWidth: 2,
    borderColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  infoColumn: {
    flex: 1,
  },
  nomeText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 2,
  },
  alterarFotoText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#7C3AED",
  },
});
