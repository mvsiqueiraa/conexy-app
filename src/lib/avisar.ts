import { Alert, Platform } from 'react-native';

/** Alert que também funciona no navegador (o Alert do RN Web não faz nada). */
export function avisar(titulo: string, mensagem?: string) {
  if (Platform.OS === 'web') window.alert(mensagem ? `${titulo}\n\n${mensagem}` : titulo);
  else Alert.alert(titulo, mensagem);
}

export function confirmar(titulo: string, mensagem: string, ok = 'Confirmar'): Promise<boolean> {
  if (Platform.OS === 'web') return Promise.resolve(window.confirm(`${titulo}\n\n${mensagem}`));
  return new Promise((resolve) =>
    Alert.alert(titulo, mensagem, [
      { text: 'Voltar', style: 'cancel', onPress: () => resolve(false) },
      { text: ok, onPress: () => resolve(true) },
    ]),
  );
}
