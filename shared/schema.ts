import { pgTable, text, serial, integer, timestamp, varchar, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

export * from "./models/auth";
import { users } from "./models/auth";

// === TABLE DEFINITIONS ===
export const jobs = pgTable("jobs", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  title: text("title").notNull(),
  clientName: text("client_name").notNull(),
  status: text("status").notNull().default("draft"),
  cloneGroupId: varchar("clone_group_id"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const lineItems = pgTable("line_items", {
  id: serial("id").primaryKey(),
  jobId: integer("job_id").notNull().references(() => jobs.id, { onDelete: 'cascade' }),
  description: text("description").notNull(),
  quantity: numeric("quantity").notNull(),
  markup: numeric("markup").notNull().default("0"),
});

export const costItems = pgTable("cost_items", {
  id: serial("id").primaryKey(),
  lineItemId: integer("line_item_id").notNull().references(() => lineItems.id, { onDelete: 'cascade' }),
  category: text("category").notNull(),
  unitCost: numeric("unit_cost").notNull().default("0"),
  quantity: numeric("quantity").notNull().default("1"),
});

export const bidCategories = pgTable("bid_categories", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  name: text("name").notNull(),
  defaultMarkup: numeric("default_markup").notNull().default("20"),
});

export const defaultSubCategories = pgTable("default_sub_categories", {
  id: serial("id").primaryKey(),
  categoryId: integer("category_id").notNull().references(() => bidCategories.id, { onDelete: 'cascade' }),
  label: text("label").notNull(),
  defaultCost: numeric("default_cost").notNull().default("0"),
});

// === RELATIONS ===
export const jobsRelations = relations(jobs, ({ one, many }) => ({
  user: one(users, {
    fields: [jobs.userId],
    references: [users.id],
  }),
  lineItems: many(lineItems),
}));

export const lineItemsRelations = relations(lineItems, ({ one, many }) => ({
  job: one(jobs, {
    fields: [lineItems.jobId],
    references: [jobs.id],
  }),
  costItems: many(costItems),
}));

export const costItemsRelations = relations(costItems, ({ one }) => ({
  lineItem: one(lineItems, {
    fields: [costItems.lineItemId],
    references: [lineItems.id],
  }),
}));

export const bidCategoriesRelations = relations(bidCategories, ({ one, many }) => ({
  user: one(users, {
    fields: [bidCategories.userId],
    references: [users.id],
  }),
  subCategories: many(defaultSubCategories),
}));

export const defaultSubCategoriesRelations = relations(defaultSubCategories, ({ one }) => ({
  category: one(bidCategories, {
    fields: [defaultSubCategories.categoryId],
    references: [bidCategories.id],
  }),
}));

export const companies = pgTable("companies", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  name: text("name").notNull(),
  contactName: text("contact_name").default(""),
  phone: text("phone").default(""),
  email: text("email").default(""),
  address: text("address").default(""),
  city: text("city").default(""),
  state: text("state").default(""),
  zip: text("zip").default(""),
  notes: text("notes").default(""),
});

export const companiesRelations = relations(companies, ({ one }) => ({
  user: one(users, {
    fields: [companies.userId],
    references: [users.id],
  }),
}));

export const expenseLibrary = pgTable("expense_library", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  name: text("name").notNull(),
  defaultCost: numeric("default_cost").notNull().default("0"),
  category: text("category").default(""),
});

export const expenseLibraryRelations = relations(expenseLibrary, ({ one }) => ({
  user: one(users, {
    fields: [expenseLibrary.userId],
    references: [users.id],
  }),
}));

// === BASE SCHEMAS ===
export const insertJobSchema = createInsertSchema(jobs).omit({
  id: true,
  userId: true,
  createdAt: true,
  updatedAt: true
});

export const insertLineItemSchema = createInsertSchema(lineItems).omit({
  id: true,
  jobId: true
});

export const insertCostItemSchema = createInsertSchema(costItems).omit({
  id: true,
  lineItemId: true
});

export const insertBidCategorySchema = createInsertSchema(bidCategories).omit({
  id: true,
  userId: true
});

export const insertDefaultSubCategorySchema = createInsertSchema(defaultSubCategories).omit({
  id: true,
  categoryId: true
});

export const insertCompanySchema = createInsertSchema(companies).omit({
  id: true,
  userId: true
});

export const insertExpenseLibrarySchema = createInsertSchema(expenseLibrary).omit({
  id: true,
  userId: true
});

// === EXPLICIT API CONTRACT TYPES ===
export type Job = typeof jobs.$inferSelect;
export type LineItem = typeof lineItems.$inferSelect;
export type CostItem = typeof costItems.$inferSelect;
export type BidCategory = typeof bidCategories.$inferSelect;
export type DefaultSubCategory = typeof defaultSubCategories.$inferSelect;

export type InsertJob = z.infer<typeof insertJobSchema>;
export type InsertLineItem = z.infer<typeof insertLineItemSchema>;
export type InsertCostItem = z.infer<typeof insertCostItemSchema>;
export type InsertBidCategory = z.infer<typeof insertBidCategorySchema>;
export type InsertDefaultSubCategory = z.infer<typeof insertDefaultSubCategorySchema>;
export type Company = typeof companies.$inferSelect;
export type InsertCompany = z.infer<typeof insertCompanySchema>;
export type ExpenseItem = typeof expenseLibrary.$inferSelect;
export type InsertExpenseItem = z.infer<typeof insertExpenseLibrarySchema>;

export type LineItemWithCosts = LineItem & { costItems: CostItem[] };
export type JobWithItems = Job & { lineItems: LineItemWithCosts[] };
export type BidCategoryWithSubs = BidCategory & { subCategories: DefaultSubCategory[] };

export type CreateJobRequest = InsertJob & {
  lineItems?: (InsertLineItem & {
    costItems?: InsertCostItem[];
  })[];
};

export type UpdateJobRequest = Partial<InsertJob> & {
  lineItems?: (InsertLineItem & {
    id?: number;
    costItems?: (InsertCostItem & { id?: number })[];
  })[];
};

export type JobResponse = JobWithItems;
export type JobsListResponse = Job[];
