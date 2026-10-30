import React, { createContext, useState, useEffect, useContext } from 'react';
import api from '../services/api';
import toast from 'react-hot-toast'; // 🔥 1. Adicionámos o toast para o aviso visual

const AuthContext = createContext({});

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null); 
  const [loading, setLoading] = useState(true);
  
  const [companies, setCompanies] = useState([]);
  const [selectedCompany, setSelectedCompany] = useState(null);

  // 🔥 2. Subimos o signOut para o topo para que o Intercetor possa usá-lo
  function signOut() {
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

      if (compRes.data.length > 0) {
        const companyToSelect = compRes.data.find(c => c.id === storedCompanyId) || compRes.data[0];
        setSelectedCompany(companyToSelect);
        api.defaults.headers['x-company-id'] = companyToSelect.id;
        localStorage.setItem('@BusinessFlow:companyId', companyToSelect.id);
      }
    } catch (error) {
      console.error("Erro ao carregar empresas", error);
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

    // 🔥 3. A MÁGICA DA UX: O Intercetor inserido com segurança na sua arquitetura
    const interceptor = api.interceptors.response.use(
      response => response,
      error => {
        if (error.response?.status === 401) {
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
  async function startSession({ token, refreshToken, user }) {
    localStorage.setItem('@BusinessFlow:token', token);
    if (refreshToken) localStorage.setItem('@BusinessFlow:refreshToken', refreshToken);
    localStorage.setItem('@BusinessFlow:user', JSON.stringify(user));
    localStorage.removeItem('@BusinessFlow:companyId'); // não herdar a empresa de outra sessão
    api.defaults.headers['x-company-id'] = undefined;

    api.defaults.headers.Authorization = `Bearer ${token}`;
    // Sem a empresa carregada as telas pedem dados sem "x-company-id" e aparecem zeradas
    // até recarregar a página (a leitura só acontecia na abertura da página).
    await loadCompanies(user);
    setUser(user);

    // Recarrega já no painel: as empresas do gestor só são lidas na abertura da página.
    // Só trocar o "#" não recarrega, e o início ficava em branco até atualizar a tela.
    window.location.replace('/#/app');
    window.location.reload();
  }

  async function signIn({ email, password }) {
    try {
      const response = await api.post('/auth/login', { email, password });
      await startSession(response.data);
    } catch (error) {
      console.error("Erro no login:", error);
      throw error;
    }
  }

  // Entrada na demonstração (sem senha), quando o servidor a ativa.
  async function signInDemo(profile) {
    const response = await api.post('/auth/demo-login', { profile }, { timeout: 25000 });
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
      signed: !!user, user, loading, signIn, signInDemo, signOut,
      companies, selectedCompany, changeCompany, updateUserData 
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);