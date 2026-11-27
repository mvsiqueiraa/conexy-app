import { Link } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { avisar } from '@/lib/avisar';
import { Button, Field, Screen, T, Traco } from '@/components/ui';
import { mensagemDeErro, supabase } from '@/lib/supabase';
import { colors, space } from '@/theme';

export default function Login() {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function entrar() {
    setEnviando(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: senha });
    setEnviando(false);
    if (error) avisar('Não foi possível entrar', mensagemDeErro(error));
  }

  return (
    <Screen>
      <View style={{ marginTop: space.xxl * 2, gap: space.sm }}>
        {/* Substituir pelo arquivo oficial da logo (assets/brand) — o manual proíbe digitar o logotipo. */}
        <T v="title" style={{ fontSize: 34, lineHeight: 40, letterSpacing: 2 }}>CONEXY</T>
        <T v="eyebrow">Logística</T>
        <Traco />
        <T v="small" style={{ marginTop: space.sm }}>Conexões que movem o Norte.</T>
      </View>

      <View style={{ gap: space.md, marginTop: space.xl }}>
        <Field label="E-mail" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" placeholder="voce@empresa.com.br" />
        <Field label="Senha" value={senha} onChangeText={setSenha} secureTextEntry autoComplete="password" placeholder="••••••••" />
        <Button title="Entrar" onPress={entrar} loading={enviando} disabled={!email || !senha} />
      </View>

      <Link href="/cadastro" style={{ color: colors.link, textAlign: 'center', marginTop: space.md }}>
        Ainda não tem conta? Cadastre-se
      </Link>
    </Screen>
  );
}
