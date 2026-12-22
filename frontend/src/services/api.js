import toast from "react-hot-toast";
import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.REACT_APP_API_URL || "http://localhost:3001/api",
});

// Variáveis para a Fila de Espera do Refresh Token
let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

// Rotas que criam, renovam ou encerram a sessão: usam o cookie. Na Vercel elas passam pelo proxy
// (vercel.json), para o cookie ser do próprio site; cookie de outro domínio o Safari bloqueia.
const SESSION_ROUTE = /^\/auth\/(login|demo-login|refresh-token|logout)$/;

api.interceptors.request.use((config) => {
  if (SESSION_ROUTE.test(config.url)) {
    config.withCredentials = true;
    if (window.location.hostname.endsWith(".vercel.app")) config.baseURL = "/api";
  }

  const token = localStorage.getItem("@BusinessFlow:token");
  const companyId = localStorage.getItem("@BusinessFlow:companyId");

  if (token) config.headers.Authorization = `Bearer ${token}`;
  if (companyId) config.headers["x-company-id"] = companyId;

  return config;
});

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const originalRequest = error.config;

    // Na demonstração nada é salvo: troca o "erro ao salvar" de cada tela por um aviso claro.
    const reason = error.response?.data?.error;
    if (error.response?.status === 403 && reason?.startsWith("A demonstração")) {
      setTimeout(() => {
        toast.dismiss();
        toast(reason, { id: "demo", icon: "ℹ️", duration: 5000 });
      }, 50);
    }

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !SESSION_ROUTE.test(originalRequest.url) &&
      !originalRequest._retry
    ) {
      // Se já está a atualizar o token, coloca esta requisição na fila de espera
      if (isRefreshing) {
        return new Promise(function (resolve, reject) {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return api(originalRequest);
          })
          .catch((err) => {
            return Promise.reject(err);
          });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const { data } = await api.post("/auth/refresh-token");

        localStorage.setItem("@BusinessFlow:token", data.token);
        originalRequest.headers.Authorization = `Bearer ${data.token}`;

        // Processa todas as requisições que estavam paradas na fila
        processQueue(null, data.token);

        return api(originalRequest);
      } catch (err) {
        processQueue(err, null);
        localStorage.clear();
        window.location.href = "/";
        return Promise.reject(err);
      } finally {
        isRefreshing = false;
      }
    }
    return Promise.reject(error);
  },
);

// Função para assinar o documento eletronicamente
export async function signDocument(documentId) {
  const response = await api.put(`/documents/${documentId}/sign`);
  return response.data;
}

// Documentos e anexos só saem com login: baixa o arquivo com o token e abre em outra aba.
export async function openProtectedFile(path) {
  const win = window.open("", "_blank"); // abre já, para o navegador não bloquear o pop-up
  try {
    const response = await api.get(path, { responseType: "blob" });
    const url = URL.createObjectURL(response.data);
    if (win) win.location.href = url;
    else window.open(url, "_blank");
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (error) {
    if (win) win.close();
    throw error;
  }
}

export default api;
