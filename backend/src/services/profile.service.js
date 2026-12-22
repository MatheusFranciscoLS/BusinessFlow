import prisma from "../config/prisma.js";
import bcrypt from "bcryptjs";


export async function getProfile(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    // 🔥 CORREÇÃO: Agora o sistema lembra-se do cargo (role) e da agência após o F5!
    select: { 
      id: true, 
      name: true, 
      email: true, 
      avatarUrl: true, 
      agencyName: true, 
      role: true, 
      companyAccessId: true,
      twoFactor: true,
    },
  });
  if (!user) throw new Error("Utilizador não encontrado.");
  return user;
}

export async function updateProfile(userId, data, avatarPath) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new Error("Utilizador não encontrado.");

  const updateData = {
    name: data.name || user.name,
    // O e-mail é o login e recebe os códigos de acesso: não muda por aqui (a tela já não deixa).
    email: user.email,
    // Garante que o nome da agência também pode ser atualizado aqui
    agencyName: data.agencyName !== undefined ? data.agencyName : user.agencyName,
  };

  if (avatarPath) {
    updateData.avatarUrl = avatarPath;
  } else if (data.removeAvatar === "true") {
    updateData.avatarUrl = null;
  }

  if (data.oldPassword && data.newPassword) {
    const passwordMatch = await bcrypt.compare(data.oldPassword, user.password);
    if (!passwordMatch) {
      throw new Error("A senha atual digitada está incorreta.");
    }
    updateData.password = await bcrypt.hash(data.newPassword, 10);
  }

  const update = prisma.user.update({
    where: { id: userId },
    data: updateData,
    // 🔥 CORREÇÃO: Devolvemos sempre a role para nunca quebrar o sistema
    select: { 
      id: true, 
      name: true, 
      email: true, 
      avatarUrl: true, 
      agencyName: true, 
      role: true, 
      companyAccessId: true 
    },
  });
  if (!updateData.password) return update;

  // Senha nova: todas as sessões abertas caem (o cookie não chega nesta rota, então a atual também).
  const [updated] = await prisma.$transaction([
    update,
    prisma.refreshToken.deleteMany({ where: { userId } }),
  ]);
  return updated;
}