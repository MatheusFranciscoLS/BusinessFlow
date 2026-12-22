import { Router } from "express";
import * as profileController from "../controllers/profile.controller.js";
import { authMiddleware } from "../middlewares/auth.js";
import multer from "multer";
import { MAX_UPLOAD_BYTES } from "../config/multer.js";
import crypto from "crypto";
import fs from "fs";
import path from "path";

// 🛡️ A VACINA DEFINITIVA: Cria a pasta ANTES do Multer ser configurado
const avatarFolder = path.resolve("uploads", "avatars");

if (!fs.existsSync(avatarFolder)) {
  fs.mkdirSync(avatarFolder, { recursive: true });
}

const IMAGE_TYPES = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" };

// Agora sim, configuramos o Multer com a certeza de que a pasta existe
const storage = multer.diskStorage({
  destination: avatarFolder, // Usa o caminho garantido
  // A extensão sai do tipo aceito, nunca do nome enviado: a pasta é pública.
  filename: (req, file, cb) =>
    cb(null, `${crypto.randomBytes(10).toString("hex")}.${IMAGE_TYPES[file.mimetype]}`),
});

const upload = multer({
  storage,
  limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 },
  fileFilter: (req, file, cb) =>
    Object.hasOwn(IMAGE_TYPES, file.mimetype)
      ? cb(null, true)
      : cb(new Error("Envie uma imagem JPG, PNG, WebP ou GIF.")),
}).single("avatar");

const avatarUpload = (req, res, next) =>
  upload(req, res, (err) => {
    if (!err) return next();
    const error = err.code === "LIMIT_FILE_SIZE" ? "A foto pode ter no máximo 5 MB." : err.message;
    return res.status(400).json({ error });
  });

const router = Router();

router.get("/", authMiddleware, profileController.show);
router.put(
  "/",
  authMiddleware,
  avatarUpload,
  profileController.update,
);

export default router;
