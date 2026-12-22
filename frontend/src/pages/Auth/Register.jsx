import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { 
  Container, LeftPanel, RightPanel, FormContainer, Form, InputGroup, Button, FooterActions,
  MobileLogo, FormRow
} from './styles';

export default function Register() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [agencyName, setAgencyName] = useState(''); 
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleRegister(e) {
    e.preventDefault();
    if (!name || !agencyName || !email || !password) return toast.error("Preencha todos os campos obrigatórios!");
    if (password.length < 6) return toast.error("A senha deve ter no mínimo 6 caracteres de segurança.");

    setLoading(true);
    try {
      await api.post('/auth/register', { name, agencyName, email, password });
      
      toast.success("Escritório cadastrado com sucesso! Faça o Login.");
      navigate('/'); 
    } catch (error) {
      const msg = error.response?.data?.error || "Erro crítico ao registrar a agência.";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Container>
      <LeftPanel>
        <h1>Junte-se ao Business<span>Flow</span></h1>
        <p>Eleve o seu escritório de contabilidade para o próximo nível com o nosso ecossistema integrado.</p>
      </LeftPanel>

<RightPanel>
        <FormContainer style={{ maxWidth: 450 }}>
          <MobileLogo>Business<span>Flow</span></MobileLogo>

          <h2>Criar Nova Conta</h2>
          <p>Configure o ambiente inicial do seu escritório.</p>

          <Form onSubmit={handleRegister}>
            <FormRow>
              <InputGroup>
                <label htmlFor="cadastro-nome-completo">Nome Completo</label>
                <input id="cadastro-nome-completo" value={name} onChange={e => setName(e.target.value)} placeholder="Sócio ou Gestor" />
              </InputGroup>

              <InputGroup>
                <label htmlFor="cadastro-escritorio">Escritório</label>
                <input id="cadastro-escritorio" value={agencyName} onChange={e => setAgencyName(e.target.value)} placeholder="Nome da Agência" />
              </InputGroup>
            </FormRow>

            <InputGroup>
              <label htmlFor="cadastro-e-mail-corporativo">E-mail Corporativo</label>
              <input id="cadastro-e-mail-corporativo" 
  type="email" 
  value={email} 
  onChange={e => setEmail(e.target.value.trim().toLowerCase())} 
  placeholder="contato@empresa.com" 
/>
            </InputGroup>

            <InputGroup>
              <label htmlFor="cadastro-senha-mestre-de">Senha Mestre de Acesso</label>
              <input id="cadastro-senha-mestre-de" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Mínimo 6 caracteres" />
            </InputGroup>

            <Button type="submit" disabled={loading} style={{ marginTop: 8 }}>
              {loading ? 'Configurando ambiente de dados...' : 'Criar Conta Gratuita'}
            </Button>
          </Form>

          <FooterActions>
            <span style={{ display: 'flex', gap: 6, justifyContent: 'center' }}>
              Já possui uma conta ativa? <Link to="/">Fazer Login</Link>
            </span>
          </FooterActions>
        </FormContainer>
      </RightPanel>
    </Container>
  );
}