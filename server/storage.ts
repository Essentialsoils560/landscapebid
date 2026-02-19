import { db } from "./db";
import {
  jobs, lineItems, costItems, bidCategories, defaultSubCategories, expenseLibrary, companies,
  type Job, type LineItem, type CostItem, type BidCategory, type DefaultSubCategory,
  type InsertJob, type InsertLineItem, type InsertCostItem,
  type JobWithItems, type LineItemWithCosts,
  type CreateJobRequest, type UpdateJobRequest,
  type BidCategoryWithSubs, type InsertBidCategory, type InsertDefaultSubCategory,
  type ExpenseItem, type InsertExpenseItem,
  type Company, type InsertCompany
} from "@shared/schema";
import { eq, and, ne, desc } from "drizzle-orm";

export interface IStorage {
  getJobs(userId: string): Promise<JobWithItems[]>;
  getJob(id: number): Promise<JobWithItems | undefined>;
  createJob(userId: string, jobData: CreateJobRequest): Promise<JobWithItems>;
  updateJob(id: number, jobData: UpdateJobRequest): Promise<JobWithItems>;
  deleteJob(id: number): Promise<void>;
  closeCloneGroup(cloneGroupId: string, winnerId: number): Promise<void>;
  getJobsByCompany(userId: string, clientName: string): Promise<JobWithItems[]>;

  getCategories(userId: string): Promise<BidCategoryWithSubs[]>;
  getCategory(id: number): Promise<BidCategoryWithSubs | undefined>;
  createCategory(userId: string, data: InsertBidCategory & { subCategories?: InsertDefaultSubCategory[] }): Promise<BidCategoryWithSubs>;
  updateCategory(id: number, data: Partial<InsertBidCategory> & { subCategories?: (InsertDefaultSubCategory & { id?: number })[] }): Promise<BidCategoryWithSubs>;
  deleteCategory(id: number): Promise<void>;
  seedDefaultCategories(userId: string): Promise<void>;

  getExpenses(userId: string): Promise<ExpenseItem[]>;
  getExpense(id: number): Promise<ExpenseItem | undefined>;
  createExpense(userId: string, data: InsertExpenseItem): Promise<ExpenseItem>;
  updateExpense(id: number, data: Partial<InsertExpenseItem>): Promise<ExpenseItem>;
  deleteExpense(id: number): Promise<void>;
  seedDefaultExpenses(userId: string): Promise<void>;

  getCompanies(userId: string): Promise<Company[]>;
  getCompany(id: number): Promise<Company | undefined>;
  createCompany(userId: string, data: InsertCompany): Promise<Company>;
  updateCompany(id: number, data: Partial<InsertCompany>): Promise<Company>;
  deleteCompany(id: number): Promise<void>;
}

const DEFAULT_EXPENSES = [
  { name: "Topsoil (per yard)", defaultCost: "45", category: "Material" },
  { name: "Mulch (per yard)", defaultCost: "35", category: "Material" },
  { name: "Sod (per sq ft)", defaultCost: "0.85", category: "Material" },
  { name: "Gravel (per ton)", defaultCost: "40", category: "Material" },
  { name: "Pavers (per sq ft)", defaultCost: "8", category: "Material" },
  { name: "Flagstone (per sq ft)", defaultCost: "12", category: "Material" },
  { name: "Drain Pipe (per ft)", defaultCost: "3.50", category: "Material" },
  { name: "Landscape Fabric (per roll)", defaultCost: "25", category: "Material" },
  { name: "Edging (per ft)", defaultCost: "2", category: "Material" },
  { name: "Fertilizer (per bag)", defaultCost: "35", category: "Material" },
  { name: "Seed Mix (per lb)", defaultCost: "8", category: "Material" },
  { name: "Bobcat / Skid Steer (per day)", defaultCost: "350", category: "Equipment" },
  { name: "Mini Excavator (per day)", defaultCost: "450", category: "Equipment" },
  { name: "Plate Compactor (per day)", defaultCost: "75", category: "Equipment" },
  { name: "Trencher (per day)", defaultCost: "200", category: "Equipment" },
  { name: "Dump Trailer Load", defaultCost: "150", category: "Trucking" },
  { name: "Delivery Fee", defaultCost: "85", category: "Trucking" },
  { name: "Disposal / Dump Fee", defaultCost: "75", category: "Trucking" },
  { name: "General Labor (per hour)", defaultCost: "35", category: "Labor" },
  { name: "Skilled Labor (per hour)", defaultCost: "55", category: "Labor" },
  { name: "Operator (per hour)", defaultCost: "65", category: "Labor" },
  { name: "Irrigation Tech (per hour)", defaultCost: "60", category: "Labor" },
  { name: "Sprinkler Head", defaultCost: "15", category: "Parts" },
  { name: "Valve Assembly", defaultCost: "45", category: "Parts" },
  { name: "PVC Pipe (per ft)", defaultCost: "1.50", category: "Parts" },
  { name: "Timer / Controller", defaultCost: "120", category: "Parts" },
];

const DEFAULT_CATEGORIES = [
  { name: "Topsoil", defaultMarkup: "20", subs: ["Material", "Machine", "Trucking", "Labor"] },
  { name: "Sod Installation", defaultMarkup: "25", subs: ["Sod Material", "Soil Prep", "Labor", "Equipment"] },
  { name: "Mulch", defaultMarkup: "20", subs: ["Material", "Delivery", "Labor"] },
  { name: "Grading", defaultMarkup: "30", subs: ["Machine", "Operator", "Fuel", "Labor"] },
  { name: "Irrigation", defaultMarkup: "25", subs: ["Parts", "Pipe/Fittings", "Labor", "Trenching"] },
  { name: "Planting", defaultMarkup: "30", subs: ["Plants/Trees", "Soil Amendments", "Labor"] },
  { name: "Hardscaping", defaultMarkup: "25", subs: ["Materials", "Equipment", "Labor", "Disposal"] },
  { name: "Drainage", defaultMarkup: "25", subs: ["Pipe/Fittings", "Gravel", "Labor", "Equipment"] },
  { name: "Fencing", defaultMarkup: "25", subs: ["Materials", "Posts", "Labor", "Equipment"] },
  { name: "Lawn Care", defaultMarkup: "20", subs: ["Seed/Fertilizer", "Equipment", "Labor"] },
];

export class DatabaseStorage implements IStorage {
  async getJobs(userId: string): Promise<JobWithItems[]> {
    const allJobs = await db.select().from(jobs).where(eq(jobs.userId, userId)).orderBy(jobs.createdAt);

    const result: JobWithItems[] = [];
    for (const job of allJobs) {
      const items = await db.select().from(lineItems).where(eq(lineItems.jobId, job.id));
      const itemsWithCosts: LineItemWithCosts[] = [];
      for (const item of items) {
        const costs = await db.select().from(costItems).where(eq(costItems.lineItemId, item.id));
        itemsWithCosts.push({ ...item, costItems: costs });
      }
      result.push({ ...job, lineItems: itemsWithCosts });
    }
    return result;
  }

  async getJob(id: number): Promise<JobWithItems | undefined> {
    const [job] = await db.select().from(jobs).where(eq(jobs.id, id));
    if (!job) return undefined;

    const items = await db.select().from(lineItems).where(eq(lineItems.jobId, id));
    const itemsWithCosts: LineItemWithCosts[] = [];
    for (const item of items) {
      const costs = await db.select().from(costItems).where(eq(costItems.lineItemId, item.id));
      itemsWithCosts.push({ ...item, costItems: costs });
    }
    return { ...job, lineItems: itemsWithCosts };
  }

  async createJob(userId: string, jobData: CreateJobRequest): Promise<JobWithItems> {
    const { lineItems: items, ...jobInfo } = jobData;
    const [job] = await db.insert(jobs).values({ ...jobInfo, userId }).returning();

    const createdItems: LineItemWithCosts[] = [];
    if (items && items.length > 0) {
      for (const item of items) {
        const { costItems: costs, ...itemInfo } = item;
        const [createdItem] = await db.insert(lineItems).values({ ...itemInfo, jobId: job.id }).returning();

        let createdCosts: CostItem[] = [];
        if (costs && costs.length > 0) {
          createdCosts = await db.insert(costItems).values(
            costs.map(c => ({ ...c, lineItemId: createdItem.id }))
          ).returning();
        }
        createdItems.push({ ...createdItem, costItems: createdCosts });
      }
    }

    return { ...job, lineItems: createdItems };
  }

  async updateJob(id: number, jobData: UpdateJobRequest): Promise<JobWithItems> {
    const { lineItems: items, ...jobInfo } = jobData;

    let updatedJob: Job;
    if (Object.keys(jobInfo).length > 0) {
      const [job] = await db.update(jobs)
        .set({ ...jobInfo, updatedAt: new Date() })
        .where(eq(jobs.id, id))
        .returning();
      updatedJob = job;
    } else {
      const [job] = await db.select().from(jobs).where(eq(jobs.id, id));
      updatedJob = job;
    }

    if (items) {
      await db.delete(lineItems).where(eq(lineItems.jobId, id));

      if (items.length > 0) {
        for (const item of items) {
          const { costItems: costs, id: _itemId, ...itemInfo } = item as any;
          const [createdItem] = await db.insert(lineItems).values({ ...itemInfo, jobId: id }).returning();

          if (costs && costs.length > 0) {
            await db.insert(costItems).values(
              costs.map((c: any) => {
                const { id: _costId, ...costInfo } = c;
                return { ...costInfo, lineItemId: createdItem.id };
              })
            );
          }
        }
      }
    }

    return await this.getJob(id) as JobWithItems;
  }

  async deleteJob(id: number): Promise<void> {
    await db.delete(jobs).where(eq(jobs.id, id));
  }

  async closeCloneGroup(cloneGroupId: string, winnerId: number): Promise<void> {
    await db.update(jobs)
      .set({ status: "closed/lost", updatedAt: new Date() })
      .where(and(
        eq(jobs.cloneGroupId, cloneGroupId),
        ne(jobs.id, winnerId),
        ne(jobs.status, "accepted")
      ));
  }

  async getJobsByCompany(userId: string, clientName: string): Promise<JobWithItems[]> {
    const allJobs = await db.select().from(jobs)
      .where(and(eq(jobs.userId, userId), eq(jobs.clientName, clientName)))
      .orderBy(desc(jobs.createdAt));

    const result: JobWithItems[] = [];
    for (const job of allJobs) {
      const items = await db.select().from(lineItems).where(eq(lineItems.jobId, job.id));
      const itemsWithCosts: LineItemWithCosts[] = [];
      for (const item of items) {
        const costs = await db.select().from(costItems).where(eq(costItems.lineItemId, item.id));
        itemsWithCosts.push({ ...item, costItems: costs });
      }
      result.push({ ...job, lineItems: itemsWithCosts });
    }
    return result;
  }

  async getCategories(userId: string): Promise<BidCategoryWithSubs[]> {
    const cats = await db.select().from(bidCategories).where(eq(bidCategories.userId, userId)).orderBy(bidCategories.name);
    const result: BidCategoryWithSubs[] = [];
    for (const cat of cats) {
      const subs = await db.select().from(defaultSubCategories).where(eq(defaultSubCategories.categoryId, cat.id));
      result.push({ ...cat, subCategories: subs });
    }
    return result;
  }

  async getCategory(id: number): Promise<BidCategoryWithSubs | undefined> {
    const [cat] = await db.select().from(bidCategories).where(eq(bidCategories.id, id));
    if (!cat) return undefined;
    const subs = await db.select().from(defaultSubCategories).where(eq(defaultSubCategories.categoryId, id));
    return { ...cat, subCategories: subs };
  }

  async createCategory(userId: string, data: InsertBidCategory & { subCategories?: InsertDefaultSubCategory[] }): Promise<BidCategoryWithSubs> {
    const { subCategories: subs, ...catInfo } = data;
    const [cat] = await db.insert(bidCategories).values({ ...catInfo, userId }).returning();

    let createdSubs: DefaultSubCategory[] = [];
    if (subs && subs.length > 0) {
      createdSubs = await db.insert(defaultSubCategories).values(
        subs.map(s => ({ ...s, categoryId: cat.id }))
      ).returning();
    }

    return { ...cat, subCategories: createdSubs };
  }

  async updateCategory(id: number, data: Partial<InsertBidCategory> & { subCategories?: (InsertDefaultSubCategory & { id?: number })[] }): Promise<BidCategoryWithSubs> {
    const { subCategories: subs, ...catInfo } = data;

    if (Object.keys(catInfo).length > 0) {
      await db.update(bidCategories).set(catInfo).where(eq(bidCategories.id, id));
    }

    if (subs) {
      await db.delete(defaultSubCategories).where(eq(defaultSubCategories.categoryId, id));
      if (subs.length > 0) {
        await db.insert(defaultSubCategories).values(
          subs.map(s => {
            const { id: _id, ...info } = s;
            return { ...info, categoryId: id };
          })
        );
      }
    }

    return await this.getCategory(id) as BidCategoryWithSubs;
  }

  async deleteCategory(id: number): Promise<void> {
    await db.delete(bidCategories).where(eq(bidCategories.id, id));
  }

  async getExpenses(userId: string): Promise<ExpenseItem[]> {
    return await db.select().from(expenseLibrary).where(eq(expenseLibrary.userId, userId)).orderBy(expenseLibrary.category, expenseLibrary.name);
  }

  async getExpense(id: number): Promise<ExpenseItem | undefined> {
    const [item] = await db.select().from(expenseLibrary).where(eq(expenseLibrary.id, id));
    return item;
  }

  async createExpense(userId: string, data: InsertExpenseItem): Promise<ExpenseItem> {
    const [item] = await db.insert(expenseLibrary).values({ ...data, userId }).returning();
    return item;
  }

  async updateExpense(id: number, data: Partial<InsertExpenseItem>): Promise<ExpenseItem> {
    const [item] = await db.update(expenseLibrary).set(data).where(eq(expenseLibrary.id, id)).returning();
    return item;
  }

  async deleteExpense(id: number): Promise<void> {
    await db.delete(expenseLibrary).where(eq(expenseLibrary.id, id));
  }

  async seedDefaultExpenses(userId: string): Promise<void> {
    const existing = await db.select().from(expenseLibrary).where(eq(expenseLibrary.userId, userId));
    if (existing.length > 0) return;

    for (const exp of DEFAULT_EXPENSES) {
      await db.insert(expenseLibrary).values({ ...exp, userId });
    }
  }

  async getCompanies(userId: string): Promise<Company[]> {
    return await db.select().from(companies).where(eq(companies.userId, userId)).orderBy(companies.name);
  }

  async getCompany(id: number): Promise<Company | undefined> {
    const [company] = await db.select().from(companies).where(eq(companies.id, id));
    return company;
  }

  async createCompany(userId: string, data: InsertCompany): Promise<Company> {
    const [company] = await db.insert(companies).values({ ...data, userId }).returning();
    return company;
  }

  async updateCompany(id: number, data: Partial<InsertCompany>): Promise<Company> {
    const [company] = await db.update(companies).set(data).where(eq(companies.id, id)).returning();
    return company;
  }

  async deleteCompany(id: number): Promise<void> {
    await db.delete(companies).where(eq(companies.id, id));
  }

  async seedDefaultCategories(userId: string): Promise<void> {
    const existing = await db.select().from(bidCategories).where(eq(bidCategories.userId, userId));
    if (existing.length > 0) return;

    for (const cat of DEFAULT_CATEGORIES) {
      const [created] = await db.insert(bidCategories).values({
        name: cat.name,
        defaultMarkup: cat.defaultMarkup,
        userId,
      }).returning();

      if (cat.subs.length > 0) {
        await db.insert(defaultSubCategories).values(
          cat.subs.map(label => ({ label, categoryId: created.id, defaultCost: "0" }))
        );
      }
    }
  }
}

export const storage = new DatabaseStorage();
