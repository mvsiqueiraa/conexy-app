import { router } from 'expo-router';
import { useState } from 'react';
import { avisar } from '@/lib/avisar';
import { Button, Field, Screen, T } from '@/components/ui';
import { mensagemDeErro, supabase } from '@/lib/supabase';

export default function Cadastro() {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function criar() {
    if (senha.length < 8) return avisar('Senha curta', 'Use pelo menos 8 caracteres.');
    setEnviando(true);
    const { data, error } = await supabase.auth.signUp({ email: email.trim(), password: senha });
    setEnviando(false);
    if (error) return avisar('Não foi possível cadastrar', mensagemDeErro(error));
    if (!data.session) {
      // Projeto com confirmação de e-mail ligada.
      avisar('Confirme seu e-mail', 'Enviamos um link de confirmação. Depois, volte e entre.');
      router.back();
    }
    // Com sessão ativa, o guard do layout leva ao onboarding.
  }

  return (
    <Screen>
      <T>Crie seu acesso. Em seguida você escolhe se é empresa, motorista ou barqueiro.</T>
      <Field label="E-mail" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
      <Field label="Senha" value={senha} onChangeText={setSenha} secureTextEntry hint="Mínimo de 8 caracteres" />
      <Button title="Criar conta" onPress={criar} loading={enviando} disabled={!email || !senha} />
    </Screen>
  );
}
