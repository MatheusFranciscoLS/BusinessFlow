import prisma from "../config/prisma.js";
import * as taskService from "../services/task.service.js";
import { clientBelongsTo } from "../services/client.service.js";

export const createTask = async (req, res) => {
  try {
    const { clientId } = req.body;
    if (clientId && !(await clientBelongsTo(req.companyId, clientId)))
      return res.status(400).json({ error: "Cliente não encontrado nesta empresa." });

    return res.status(201).json(await taskService.createSeries(req.companyId, req.body));
  } catch (err) {
    return res.status(500).json({ error: "Erro ao criar a tarefa." });
  }
};

export const getTasks = async (req, res) => {
  try {
    const { role, userEmail, page = 1, limit } = req.query;
    let where = { companyId: req.companyId };

    if (role === "CLIENT") {
      const clientRecord = await prisma.client.findFirst({
        where: { companyId: req.companyId, email: userEmail },
      });
      if (!clientRecord) return res.json([]);
      where.clientId = clientRecord.id;
    }

    const { tasks, total, take } = await taskService.list(where, page, limit);

    res.set("X-Total-Count", total);
    res.set("X-Total-Pages", Math.ceil(total / take));
    res.set("X-Current-Page", page);
    res.set(
      "Access-Control-Expose-Headers",
      "X-Total-Count, X-Total-Pages, X-Current-Page",
    );

    return res.json(tasks);
  } catch (err) {
    return res.status(500).json({ error: "Erro ao buscar as tarefas." });
  }
};

export const getAlerts = async (req, res) => {
  try {
    const { role, userEmail } = req.query;
    let clientIdFilter = undefined;

    if (role === "CLIENT") {
      const clientRecord = await prisma.client.findFirst({
        where: { companyId: req.companyId, email: userEmail },
      });
      if (!clientRecord) return res.json({ total: 0 });
      clientIdFilter = clientRecord.id;
    }

    const pendingBpo = await prisma.transaction.count({
      where: {
        companyId: req.companyId,
        clientId: clientIdFilter,
        status: { not: "PAGO" },
      },
    });

    const pendingTasks = await prisma.task.count({
      where: {
        companyId: req.companyId,
        clientId: clientIdFilter,
        status: { not: "CONCLUIDO" },
      },
    });

    return res.json({ total: pendingBpo + pendingTasks });
  } catch (err) {
    return res.status(500).json({ error: "Erro ao buscar alertas." });
  }
};

export const updateTask = async (req, res) => {
  try {
    const { status, priority, dueDate, description } = req.body;
    // Filtra pela empresa: tarefa de outra empresa não é encontrada.
    const result = await prisma.task.updateMany({
      where: { id: req.params.id, companyId: req.companyId },
      data: {
        ...(status && { status }),
        ...(priority && { priority }),
        ...(description && { description }),
        ...(dueDate && { dueDate: new Date(dueDate) }),
      },
    });
    if (result.count === 0)
      return res.status(404).json({ error: "Tarefa não encontrada." });

    const task = await prisma.task.findUnique({ where: { id: req.params.id } });
    return res.json(task);
  } catch (err) {
    return res.status(500).json({ error: "Erro ao atualizar a tarefa." });
  }
};

export const deleteTask = async (req, res) => {
  try {
    const result = await prisma.task.deleteMany({
      where: { id: req.params.id, companyId: req.companyId },
    });
    if (result.count === 0)
      return res.status(404).json({ error: "Tarefa não encontrada." });
    return res.json({ message: "Tarefa excluída." });
  } catch (err) {
    return res.status(500).json({ error: "Erro ao excluir a tarefa." });
  }
};

export const autoScan = async (req, res) => {
  try {
    const newTasksGenerated = await taskService.scanCertificates(req.companyId);
    return res.json({ message: "Varredura concluída", newTasksGenerated });
  } catch (err) {
    return res.status(500).json({ error: "Erro na automação." });
  }
};
