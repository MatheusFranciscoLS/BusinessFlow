import * as authService from "../services/auth.service.js";
import { z } from "zod";
import { isDemoEnabled } from "../utils/demo.js";
import { setTwoFactor } from "../services/twoFactor.service.js";

const validationError = (res, error, title) =>
  res.status(400).json({
    error: title,
    details: error.issues.map((issue) => issue.message),
  });

export async function register(req, res) {
  try {
    const result = await authService.register(req.body);
    return res.status(201).json(result);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return validationError(res, error, "Erro de validação");
    }
    return res.status(error.status || 400).json({ error: error.message });
  }
}

// O refresh token só viaja neste cookie: o JavaScript da página não consegue lê-lo.
const COOKIE = "bf_refresh";
const COOKIE_OPTIONS = { httpOnly: true, secure: true, sameSite: "strict", path: "/api/auth" };
const readCookie = (req) => req.headers.cookie?.match(/(?:^|;\s*)bf_refresh=([^;]+)/)?.[1];

function sendSession(res, { refreshToken, ...session }) {
  res.cookie(COOKIE, refreshToken, { ...COOKIE_OPTIONS, maxAge: 1000 * 60 * 60 * 24 * 7 });
  return res.status(200).json(session);
}

// O que a tela de login precisa saber para se montar.
export function publicConfig(req, res) {
  return res.json({
    registrationOpen: authService.isRegistrationOpen(),
    demoEnabled: isDemoEnabled(),
  });
}

export async function demoLogin(req, res) {
  try {
    const result = await authService.demoLogin(req.body?.profile);
    return sendSession(res, result);
  } catch (error) {
    return res.status(error.status || 400).json({ error: error.message });
  }
}

export async function login(req, res) {
  try {
    const result = await authService.login(req.body);
    if (result.twoFactor) return res.status(200).json(result);
    return sendSession(res, result);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return validationError(res, error, "Dados inválidos");
    }
    return res.status(error.status || 401).json({ error: error.message });
  }
}

export async function loginCode(req, res) {
  try {
    return sendSession(res, await authService.loginWithCode(req.body));
  } catch (error) {
    return res.status(error.status || 401).json({ error: error.message });
  }
}

export async function twoFactor(req, res) {
  try {
    return res.json(await setTwoFactor(req.user.id, req.body || {}, authService.hashToken(readCookie(req) || "")));
  } catch (error) {
    return res.status(error.status || 500).json({ error: error.status ? error.message : "Não foi possível salvar." });
  }
}

export async function refreshToken(req, res) {
  try {
    const result = await authService.refreshToken(readCookie(req));
    return res.status(200).json(result);
  } catch (error) {
    return res.status(401).json({ error: error.message });
  }
}

export async function logout(req, res) {
  try {
    await authService.logout(readCookie(req));
    res.clearCookie(COOKIE, COOKIE_OPTIONS);
    return res.status(200).json({ message: "Logout realizado com sucesso." });
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
}

export async function forgotPassword(req, res) {
  try {
    const { email } = req.body;
    const result = await authService.sendForgotPasswordEmail(email);
    return res.status(200).json(result);
  } catch (error) {
    return res.status(500).json({ error: "Não foi possível processar o pedido." });
  }
}

export async function resetPassword(req, res) {
  try {
    const { email, token, newPassword } = req.body;
    await authService.resetPassword(email, token, newPassword);
    return res.status(200).json({ message: "Senha atualizada com sucesso!" });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return validationError(res, error, "Dados inválidos");
    }
    return res.status(400).json({ error: error.message });
  }
}
