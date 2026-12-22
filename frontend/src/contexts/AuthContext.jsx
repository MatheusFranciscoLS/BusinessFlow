import React, { createContext, useState, useEffect, useContext } from 'react';
import api from '../services/api';
import toast from 'react-hot-toast'; // 1. Adicionámos o toast para o aviso visual

const AuthContext = createContext({});

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null); 
  const [loading, setLoading] = useState(true);
  
  const [companies, setCompanies] = useState([]);
  const [selectedCompany, setSelectedCompany] = useState(null);
  const [companiesFailed, setCompaniesFailed] = useState(false);

  // 2. Subimos o signOut para o topo para que o Intercetor possa usá-lo
  async function signOut() {
    await api.post('/auth/logout')?.catch(() => {}); // encerra a sessão no servidor e apaga o cookie
    localStorage.removeItem('@BusinessFlow:token');
    localStorage.removeItem('@BusinessFlow:refreshToken');
    localStorage.removeItem('@BusinessFlow:user');
    localStorage.removeItem('@BusinessFlow:companyId'); 
    api.defaults.headers.Authorization = undefined;
    api.defaults.headers['x-company-id'] = undefined;
    setUser(null);
    setCompanies([]);
    setSelectedCompany(null);
    window.location.href = '/';
  }

  // O gestor precisa da empresa escolhida antes de qualquer tela (o cliente do portal não usa).
  async function loadCompanies(currentUser) {
    if (currentUser.role === 'CLIENT') return;
    try {
      const storedCompanyId = localStorage.getItem('@BusinessFlow:companyId');
      const compRes = await api.get('/companies');
      setCompanies(compRes.data);
      setCompaniesFailed(false);

      if (compRes.data.length > 0) {
        const companyToSelect = compRes.data.find(c => c.id === storedCompanyId) || compRes.data[0];
        setSelectedCompany(companyToSelect);
        api.defaults.headers['x-company-id'] = companyToSelect.id;
        localStorage.setItem('@BusinessFlow:companyId', companyToSelect.id);
      }
    } catch (error) {
      console.error("Erro ao carregar empresas", error);
      setCompaniesFailed(true);
    }
  }

  useEffect(() => {
    async function loadStorageData() {
      const storedToken = localStorage.getItem('@BusinessFlow:token');
      const storedUser = localStorage.getItem('@BusinessFlow:user');

      if (storedToken && storedUser) {
        api.defaults.headers.Authorization = `Bearer ${storedToken}`;
        const parsedUser = JSON.parse(storedUser);
        setUser(parsedUser);
        await loadCompanies(parsedUser);
      }
      setLoading(false);
    }

    loadStorageData();

    // 3. A DA UX: O Intercetor inserido com segurança na sua arquitetura
    const interceptor = api.interceptors.response.use(
      response => response,
      error => {
        if (error.response?.status === 401 && !error.config?.url?.startsWith('/auth/')) {
          toast.error("A sua sessão expirou por segurança. Faça login novamente.", { duration: 5000 });
          signOut(); // Expulsa o "fantasma" automaticamente!
        }
        return Promise.reject(error);
      }
    );

    // Limpa o intercetor quando o componente for desmontado
    return () => api.interceptors.response.eject(interceptor);
  }, []);

  // Guarda a sessão devolvida pelo servidor e entra no painel.
  async function startSession({ token, user }) {
    localStorage.setItem('@BusinessFlow:token', token);
    localStorage.setItem('@BusinessFlow:user', JSON.stringify(user));
    localStorage.removeItem('@BusinessFlow:companyId'); // não herdar a empresa de outra sessão
    api.defaults.headers['x-company-id'] = undefined;

    api.defaults.headers.Authorization = `Bearer ${token}`;
    // Sem a empresa carregada as telas pedem dados sem "x-company-id" e aparecem zeradas
    // até recarregar a página (a leitura só acontecia na abertura da página).
    await loadCompanies(user);
    setUser(user);

    // Redirecionamento suave
    window.location.href = '/#/app';
  }

  async function signIn({ email, password }) {
    try {
      const response = await api.post('/auth/login', { email, password }, { timeout: 30000 });
      // Com duas etapas ligadas a sessão só abre depois do código.
      if (response.data.twoFactor) return response.data;
      await startSession(response.data);
    } catch (error) {
      console.error("Erro no login:", error);
      throw error;
    }
  }

  async function signInCode(challenge, code) {
    const response = await api.post('/auth/login-code', { challenge, code });
    await startSession(response.data);
  }

  // Entrada na demonstração (sem senha), quando o servidor a ativa.
  async function signInDemo(profile) {
    const response = await api.post('/auth/demo-login', { profile }, { timeout: 60000 }); // a 1ª entrada do mês recarrega os dados
    await startSession(response.data);
  }

  function changeCompany(companyId) {
    const comp = companies.find(c => c.id === companyId);
    if (comp) {
      setSelectedCompany(comp);
      api.defaults.headers['x-company-id'] = comp.id;
      localStorage.setItem('@BusinessFlow:companyId', comp.id);
      window.location.reload(); 
    }
  }

  function updateUserData(newData) {
    const updatedUser = { ...user, ...newData };
    setUser(updatedUser);
    localStorage.setItem('@BusinessFlow:user', JSON.stringify(updatedUser));
  }

  return (
    <AuthContext.Provider value={{ 
      signed: !!user, user, loading, signIn, signInCode, signInDemo, signOut,
      companies, selectedCompany, companiesFailed, changeCompany, updateUserData 
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);