import { useState } from "react";
import { useLocation } from "wouter";
import { useExpenses, useCreateExpense, useUpdateExpense, useDeleteExpense } from "@/hooks/use-expenses";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { ArrowLeft, Plus, Trash2, Save, X, Pencil, Library, Loader2, Search } from "lucide-react";
import { type ExpenseItem } from "@shared/schema";

function ExpenseEditor({
  expense,
  onSave,
  onCancel,
  isSaving,
}: {
  expense?: ExpenseItem;
  onSave: (data: any) => void;
  onCancel: () => void;
  isSaving: boolean;
}) {
  const [name, setName] = useState(expense?.name || "");
  const [defaultCost, setDefaultCost] = useState(expense?.defaultCost ? Number(expense.defaultCost) : 0);
  const [category, setCategory] = useState(expense?.category || "");

  const handleSubmit = () => {
    if (!name.trim()) return;
    onSave({
      name: name.trim(),
      defaultCost: String(defaultCost),
      category: category.trim(),
    });
  };

  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-end gap-3 flex-wrap">
          <div className="flex-1 min-w-[200px]">
            <label className="text-xs font-medium text-muted-foreground mb-1 block">Expense Name</label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Topsoil (per yard)"
              className="text-sm"
              data-testid="input-expense-name"
            />
          </div>
          <div className="w-28">
            <label className="text-xs font-medium text-muted-foreground mb-1 block">Default Cost</label>
            <Input
              type="number"
              step="0.01"
              min="0"
              value={defaultCost === 0 ? "" : defaultCost}
              onChange={(e) => setDefaultCost(e.target.value === "" ? 0 : parseFloat(e.target.value))}
              placeholder="$0.00"
              className="text-right text-sm tabular-nums"
              data-testid="input-expense-cost"
            />
          </div>
          <div className="w-32">
            <label className="text-xs font-medium text-muted-foreground mb-1 block">Group</label>
            <Input
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="e.g. Material"
              className="text-sm"
              data-testid="input-expense-category"
            />
          </div>
          <div className="flex gap-1">
            <Button
              type="button"
              size="sm"
              onClick={handleSubmit}
              disabled={!name.trim() || isSaving}
              data-testid="button-save-expense"
            >
              {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={onCancel} data-testid="button-cancel-expense">
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function Expenses() {
  const [, setLocation] = useLocation();
  const { data: expenses, isLoading } = useExpenses();
  const createExpense = useCreateExpense();
  const updateExpense = useUpdateExpense();
  const deleteExpense = useDeleteExpense();
  const [editingId, setEditingId] = useState<number | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const handleCreate = async (data: any) => {
    await createExpense.mutateAsync(data);
    setIsCreating(false);
  };

  const handleUpdate = async (data: any) => {
    if (editingId === null) return;
    await updateExpense.mutateAsync({ id: editingId, ...data });
    setEditingId(null);
  };

  const handleDelete = async (id: number) => {
    await deleteExpense.mutateAsync(id);
  };

  const filteredExpenses = expenses?.filter(exp =>
    exp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (exp.category || "").toLowerCase().includes(searchTerm.toLowerCase())
  );

  const groupedExpenses = filteredExpenses?.reduce((groups, exp) => {
    const group = exp.category || "Other";
    if (!groups[group]) groups[group] = [];
    groups[group].push(exp);
    return groups;
  }, {} as Record<string, ExpenseItem[]>);

  if (isLoading) {
    return (
      <div className="container max-w-4xl mx-auto py-10 px-4 space-y-4">
        <Skeleton className="h-10 w-48" />
        {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-16 rounded-xl" />)}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      <header className="sticky top-0 z-30 bg-background/80 backdrop-blur-md border-b border-border/50">
        <div className="container max-w-4xl mx-auto px-4 py-4 flex justify-between items-center flex-wrap gap-2">
          <div className="flex items-center gap-4">
            <Button type="button" variant="ghost" size="icon" onClick={() => setLocation("/")} data-testid="button-back-expenses">
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-xl font-display font-bold text-foreground flex items-center gap-2">
                <Library className="h-5 w-5 text-primary" />
                Expense Library
              </h1>
              <p className="text-xs text-muted-foreground">Reusable costs you can add to any line item</p>
            </div>
          </div>
          {!isCreating && (
            <Button onClick={() => setIsCreating(true)} size="sm" data-testid="button-new-expense">
              <Plus className="h-4 w-4 mr-2" />
              New Expense
            </Button>
          )}
        </div>
      </header>

      <main className="container max-w-4xl mx-auto px-4 py-8 space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search expenses..."
            className="pl-10 bg-muted/50 border-transparent focus:bg-background transition-colors"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            data-testid="input-search-expenses"
          />
        </div>

        {isCreating && (
          <ExpenseEditor
            onSave={handleCreate}
            onCancel={() => setIsCreating(false)}
            isSaving={createExpense.isPending}
          />
        )}

        {expenses && expenses.length === 0 && !isCreating && (
          <div className="text-center py-20 bg-muted/30 rounded-3xl border-2 border-dashed border-muted">
            <div className="mx-auto h-16 w-16 bg-muted rounded-full flex items-center justify-center mb-4">
              <Library className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium text-foreground">No expenses yet</h3>
            <p className="text-muted-foreground mt-1 max-w-sm mx-auto">
              Build your expense library to quickly add costs to any line item.
            </p>
            <Button variant="outline" className="mt-4" onClick={() => setIsCreating(true)}>
              Add Expense
            </Button>
          </div>
        )}

        {groupedExpenses && Object.entries(groupedExpenses).map(([group, items]) => (
          <div key={group}>
            <div className="flex items-center gap-2 mb-2 mt-4">
              <Badge variant="secondary" className="text-xs">{group}</Badge>
              <span className="text-xs text-muted-foreground">{items.length} item{items.length !== 1 ? "s" : ""}</span>
            </div>
            <div className="space-y-1.5">
              {items.map(exp => (
                <div key={exp.id}>
                  {editingId === exp.id ? (
                    <ExpenseEditor
                      expense={exp}
                      onSave={handleUpdate}
                      onCancel={() => setEditingId(null)}
                      isSaving={updateExpense.isPending}
                    />
                  ) : (
                    <Card className="hover-elevate overflow-visible" data-testid={`card-expense-${exp.id}`}>
                      <CardContent className="p-3">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 flex-1 min-w-0">
                            <span className="text-sm font-medium text-foreground truncate" data-testid={`text-expense-name-${exp.id}`}>
                              {exp.name}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-sm font-bold tabular-nums text-foreground" data-testid={`text-expense-cost-${exp.id}`}>
                              ${Number(exp.defaultCost).toFixed(2)}
                            </span>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => setEditingId(exp.id)}
                              data-testid={`button-edit-expense-${exp.id}`}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button type="button" variant="ghost" size="icon" className="text-muted-foreground" data-testid={`button-delete-expense-${exp.id}`}>
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Delete "{exp.name}"?</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    This will remove this expense from your library. Existing jobs won't be affected.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction onClick={() => handleDelete(exp.id)}>
                                    Delete
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </main>
    </div>
  );
}
