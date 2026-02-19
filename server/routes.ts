import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { setupAuth, registerAuthRoutes } from "./replit_integrations/auth";
import { z } from "zod";
import { insertBidCategorySchema, insertDefaultSubCategorySchema, insertExpenseLibrarySchema, insertCompanySchema } from "@shared/schema";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  await setupAuth(app);
  registerAuthRoutes(app);

  const requireAuth = (req: any, res: any, next: any) => {
    if (req.isAuthenticated()) {
      return next();
    }
    res.status(401).json({ message: "Unauthorized" });
  };

  // Jobs Routes
  app.get(api.jobs.list.path, requireAuth, async (req, res) => {
    const userId = (req.user as any).claims.sub;
    const jobs = await storage.getJobs(userId);
    res.json(jobs);
  });

  app.get(api.jobs.get.path, requireAuth, async (req, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ message: "Invalid ID" });

    const job = await storage.getJob(id);
    if (!job) return res.status(404).json({ message: "Job not found" });

    const userId = (req.user as any).claims.sub;
    if (job.userId !== userId) return res.status(403).json({ message: "Forbidden" });

    res.json(job);
  });

  app.post(api.jobs.create.path, requireAuth, async (req, res) => {
    try {
      const input = api.jobs.create.input.parse(req.body);
      const userId = (req.user as any).claims.sub;
      const job = await storage.createJob(userId, input);
      res.status(201).json(job);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  app.put(api.jobs.update.path, requireAuth, async (req, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ message: "Invalid ID" });

    const existingJob = await storage.getJob(id);
    if (!existingJob) return res.status(404).json({ message: "Job not found" });
    
    const userId = (req.user as any).claims.sub;
    if (existingJob.userId !== userId) return res.status(403).json({ message: "Forbidden" });

    try {
      const input = api.jobs.update.input.parse(req.body);
      const job = await storage.updateJob(id, input);

      if (input.status === "accepted" && job.cloneGroupId) {
        await storage.closeCloneGroup(job.cloneGroupId, job.id);
      }

      res.json(job);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  app.delete(api.jobs.delete.path, requireAuth, async (req, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ message: "Invalid ID" });

    const existingJob = await storage.getJob(id);
    if (!existingJob) return res.status(404).json({ message: "Job not found" });
    
    const userId = (req.user as any).claims.sub;
    if (existingJob.userId !== userId) return res.status(403).json({ message: "Forbidden" });

    await storage.deleteJob(id);
    res.status(204).send();
  });

  // Clone Job Route
  app.post("/api/jobs/:id/clone", requireAuth, async (req, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ message: "Invalid ID" });

    const existingJob = await storage.getJob(id);
    if (!existingJob) return res.status(404).json({ message: "Job not found" });

    const userId = (req.user as any).claims.sub;
    if (existingJob.userId !== userId) return res.status(403).json({ message: "Forbidden" });

    const groupId = existingJob.cloneGroupId || `group-${existingJob.id}-${Date.now()}`;

    if (!existingJob.cloneGroupId) {
      await storage.updateJob(id, { cloneGroupId: groupId } as any);
    }

    const cloneData = {
      title: `${existingJob.title} (Copy)`,
      clientName: existingJob.clientName,
      status: "draft" as const,
      cloneGroupId: groupId,
      lineItems: existingJob.lineItems.map(item => ({
        description: item.description,
        quantity: item.quantity,
        markup: item.markup,
        costItems: item.costItems.map(c => ({
          category: c.category,
          unitCost: c.unitCost,
          quantity: c.quantity,
        })),
      })),
    };

    const clonedJob = await storage.createJob(userId, cloneData);
    res.status(201).json(clonedJob);
  });

  // Get Jobs by Company
  app.get("/api/companies/:name/jobs", requireAuth, async (req, res) => {
    const userId = (req.user as any).claims.sub;
    const clientName = decodeURIComponent(req.params.name);
    const companyJobs = await storage.getJobsByCompany(userId, clientName);
    res.json(companyJobs);
  });

  // Category Template Routes
  app.get("/api/categories", requireAuth, async (req, res) => {
    const userId = (req.user as any).claims.sub;
    await storage.seedDefaultCategories(userId);
    const categories = await storage.getCategories(userId);
    res.json(categories);
  });

  const categoryInputSchema = insertBidCategorySchema.extend({
    subCategories: z.array(insertDefaultSubCategorySchema).optional(),
  });

  app.post("/api/categories", requireAuth, async (req, res) => {
    try {
      const input = categoryInputSchema.parse(req.body);
      const userId = (req.user as any).claims.sub;
      const category = await storage.createCategory(userId, input);
      res.status(201).json(category);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  app.put("/api/categories/:id", requireAuth, async (req, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ message: "Invalid ID" });

    const existing = await storage.getCategory(id);
    if (!existing) return res.status(404).json({ message: "Category not found" });

    const userId = (req.user as any).claims.sub;
    if (existing.userId !== userId) return res.status(403).json({ message: "Forbidden" });

    try {
      const input = categoryInputSchema.partial().extend({
        subCategories: z.array(insertDefaultSubCategorySchema.extend({ id: z.number().optional() })).optional()
      }).parse(req.body);
      const category = await storage.updateCategory(id, input);
      res.json(category);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  app.delete("/api/categories/:id", requireAuth, async (req, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ message: "Invalid ID" });

    const existing = await storage.getCategory(id);
    if (!existing) return res.status(404).json({ message: "Category not found" });

    const userId = (req.user as any).claims.sub;
    if (existing.userId !== userId) return res.status(403).json({ message: "Forbidden" });

    await storage.deleteCategory(id);
    res.status(204).send();
  });

  // Expense Library Routes
  app.get("/api/expenses", requireAuth, async (req, res) => {
    const userId = (req.user as any).claims.sub;
    await storage.seedDefaultExpenses(userId);
    const expenses = await storage.getExpenses(userId);
    res.json(expenses);
  });

  app.post("/api/expenses", requireAuth, async (req, res) => {
    try {
      const input = insertExpenseLibrarySchema.parse(req.body);
      const userId = (req.user as any).claims.sub;
      const expense = await storage.createExpense(userId, input);
      res.status(201).json(expense);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  app.put("/api/expenses/:id", requireAuth, async (req, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ message: "Invalid ID" });

    const existing = await storage.getExpense(id);
    if (!existing) return res.status(404).json({ message: "Expense not found" });

    const userId = (req.user as any).claims.sub;
    if (existing.userId !== userId) return res.status(403).json({ message: "Forbidden" });

    try {
      const input = insertExpenseLibrarySchema.partial().parse(req.body);
      const expense = await storage.updateExpense(id, input);
      res.json(expense);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  app.delete("/api/expenses/:id", requireAuth, async (req, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ message: "Invalid ID" });

    const existing = await storage.getExpense(id);
    if (!existing) return res.status(404).json({ message: "Expense not found" });

    const userId = (req.user as any).claims.sub;
    if (existing.userId !== userId) return res.status(403).json({ message: "Forbidden" });

    await storage.deleteExpense(id);
    res.status(204).send();
  });

  // Company Routes
  app.get("/api/companies", requireAuth, async (req, res) => {
    const userId = (req.user as any).claims.sub;
    const result = await storage.getCompanies(userId);
    res.json(result);
  });

  app.post("/api/companies", requireAuth, async (req, res) => {
    try {
      const input = insertCompanySchema.parse(req.body);
      const userId = (req.user as any).claims.sub;
      const company = await storage.createCompany(userId, input);
      res.status(201).json(company);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  app.put("/api/companies/:id", requireAuth, async (req, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ message: "Invalid ID" });

    const existing = await storage.getCompany(id);
    if (!existing) return res.status(404).json({ message: "Company not found" });

    const userId = (req.user as any).claims.sub;
    if (existing.userId !== userId) return res.status(403).json({ message: "Forbidden" });

    try {
      const input = insertCompanySchema.partial().parse(req.body);
      const company = await storage.updateCompany(id, input);
      res.json(company);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  app.delete("/api/companies/:id", requireAuth, async (req, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ message: "Invalid ID" });

    const existing = await storage.getCompany(id);
    if (!existing) return res.status(404).json({ message: "Company not found" });

    const userId = (req.user as any).claims.sub;
    if (existing.userId !== userId) return res.status(403).json({ message: "Forbidden" });

    await storage.deleteCompany(id);
    res.status(204).send();
  });

  return httpServer;
}
