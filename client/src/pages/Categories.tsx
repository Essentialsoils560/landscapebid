import { useState } from "react";
import { useLocation } from "wouter";
import { useCategories, useCreateCategory, useUpdateCategory, useDeleteCategory } from "@/hooks/use-categories";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { ArrowLeft, Plus, Trash2, Save, X, Pencil, Tags, Loader2 } from "lucide-react";
import { type BidCategoryWithSubs } from "@shared/schema";

function CategoryEditor({
  category,
  onSave,
  onCancel,
  isSaving,
}: {
  category?: BidCategoryWithSubs;
  onSave: (data: any) => void;
  onCancel: () => void;
  isSaving: boolean;
}) {
  const [name, setName] = useState(category?.name || "");
  const [defaultMarkup, setDefaultMarkup] = useState(category?.defaultMarkup ? Number(category.defaultMarkup) : 20);
  const [subs, setSubs] = useState<{ label: string; defaultCost: number }[]>(
    category?.subCategories?.map(s => ({ label: s.label, defaultCost: Number(s.defaultCost) })) ||
    [{ label: "", defaultCost: 0 }]
  );

  const handleSubmit = () => {
    if (!name.trim()) return;
    onSave({
      name: name.trim(),
      defaultMarkup: String(defaultMarkup),
      subCategories: subs.filter(s => s.label.trim()).map(s => ({
        label: s.label.trim(),
        defaultCost: String(s.defaultCost),
      })),
    });
  };

  return (
    <Card>
      <CardContent className="p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_120px] gap-4">
          <div>
            <label className="text-sm font-medium text-muted-foreground mb-1.5 block">Category Name</label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Topsoil, Sod Installation..."
              className="font-medium"
              data-testid="input-category-name"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-muted-foreground mb-1.5 block">Default Markup %</label>
            <Input
              type="number"
              min="0"
              step="1"
              value={defaultMarkup === 0 ? "" : defaultMarkup}
              onChange={(e) => setDefaultMarkup(e.target.value === "" ? 0 : parseFloat(e.target.value))}
              className="text-right tabular-nums"
              data-testid="input-category-markup"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm font-medium text-muted-foreground">Sub-Categories</label>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setSubs([...subs, { label: "", defaultCost: 0 }])}
              className="text-xs gap-1"
              data-testid="button-add-sub"
            >
              <Plus className="h-3 w-3" />
              Add Sub-Category
            </Button>
          </div>
          <div className="space-y-2">
            {subs.map((sub, i) => (
              <div key={i} className="flex items-center gap-2">
                <Input
                  value={sub.label}
                  onChange={(e) => {
                    const updated = [...subs];
                    updated[i] = { ...updated[i], label: e.target.value };
                    setSubs(updated);
                  }}
                  placeholder="e.g. Material, Labor, Machine..."
                  className="flex-1 text-sm"
                  data-testid={`input-sub-label-${i}`}
                />
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  value={sub.defaultCost === 0 ? "" : sub.defaultCost}
                  onChange={(e) => {
                    const updated = [...subs];
                    updated[i] = { ...updated[i], defaultCost: e.target.value === "" ? 0 : parseFloat(e.target.value) };
                    setSubs(updated);
                  }}
                  placeholder="Default $"
                  className="w-28 text-right text-sm tabular-nums"
                  data-testid={`input-sub-cost-${i}`}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setSubs(subs.filter((_, idx) => idx !== i))}
                  className="text-muted-foreground shrink-0"
                  data-testid={`button-remove-sub-${i}`}
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t">
          <Button type="button" variant="outline" onClick={onCancel} data-testid="button-cancel-category">
            <X className="h-4 w-4 mr-2" />
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={!name.trim() || isSaving}
            data-testid="button-save-category"
          >
            {isSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
            {category ? "Update" : "Create"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default function Categories() {
  const [, setLocation] = useLocation();
  const { data: categories, isLoading } = useCategories();
  const createCategory = useCreateCategory();
  const updateCategory = useUpdateCategory();
  const deleteCategory = useDeleteCategory();
  const [editingId, setEditingId] = useState<number | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const handleCreate = async (data: any) => {
    await createCategory.mutateAsync(data);
    setIsCreating(false);
  };

  const handleUpdate = async (data: any) => {
    if (editingId === null) return;
    await updateCategory.mutateAsync({ id: editingId, ...data });
    setEditingId(null);
  };

  const handleDelete = async (id: number) => {
    await deleteCategory.mutateAsync(id);
  };

  if (isLoading) {
    return (
      <div className="container max-w-4xl mx-auto py-10 px-4 space-y-4">
        <Skeleton className="h-10 w-48" />
        {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-20 rounded-xl" />)}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      <header className="sticky top-0 z-30 bg-background/80 backdrop-blur-md border-b border-border/50">
        <div className="container max-w-4xl mx-auto px-4 py-4 flex justify-between items-center flex-wrap gap-2">
          <div className="flex items-center gap-4">
            <Button type="button" variant="ghost" size="icon" onClick={() => setLocation("/")} data-testid="button-back-categories">
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-xl font-display font-bold text-foreground flex items-center gap-2">
                <Tags className="h-5 w-5 text-primary" />
                Category Templates
              </h1>
              <p className="text-xs text-muted-foreground">Set up your cost categories to auto-populate line items</p>
            </div>
          </div>
          {!isCreating && (
            <Button onClick={() => setIsCreating(true)} size="sm" data-testid="button-new-category">
              <Plus className="h-4 w-4 mr-2" />
              New Category
            </Button>
          )}
        </div>
      </header>

      <main className="container max-w-4xl mx-auto px-4 py-8 space-y-4">
        {isCreating && (
          <CategoryEditor
            onSave={handleCreate}
            onCancel={() => setIsCreating(false)}
            isSaving={createCategory.isPending}
          />
        )}

        {categories && categories.length === 0 && !isCreating && (
          <div className="text-center py-20 bg-muted/30 rounded-3xl border-2 border-dashed border-muted">
            <div className="mx-auto h-16 w-16 bg-muted rounded-full flex items-center justify-center mb-4">
              <Tags className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium text-foreground">No categories yet</h3>
            <p className="text-muted-foreground mt-1 max-w-sm mx-auto">
              Create category templates to speed up building estimates.
            </p>
            <Button variant="outline" className="mt-4" onClick={() => setIsCreating(true)}>
              Create Category
            </Button>
          </div>
        )}

        {categories?.map(cat => (
          <div key={cat.id}>
            {editingId === cat.id ? (
              <CategoryEditor
                category={cat}
                onSave={handleUpdate}
                onCancel={() => setEditingId(null)}
                isSaving={updateCategory.isPending}
              />
            ) : (
              <Card className="hover-elevate overflow-visible" data-testid={`card-category-${cat.id}`}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-2 flex-wrap">
                        <h3 className="text-base font-bold text-foreground">{cat.name}</h3>
                        <Badge variant="secondary" className="text-xs tabular-nums">
                          {cat.defaultMarkup}% markup
                        </Badge>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {cat.subCategories.map(sub => (
                          <Badge key={sub.id} variant="outline" className="text-xs font-normal">
                            {sub.label}
                            {Number(sub.defaultCost) > 0 && (
                              <span className="ml-1 text-muted-foreground tabular-nums">
                                ${Number(sub.defaultCost).toFixed(0)}
                              </span>
                            )}
                          </Badge>
                        ))}
                        {cat.subCategories.length === 0 && (
                          <span className="text-xs text-muted-foreground italic">No sub-categories</span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => setEditingId(cat.id)}
                        data-testid={`button-edit-category-${cat.id}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button type="button" variant="ghost" size="icon" className="text-muted-foreground" data-testid={`button-delete-category-${cat.id}`}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete "{cat.name}"?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This will remove this category template. Existing jobs won't be affected.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDelete(cat.id)}>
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
      </main>
    </div>
  );
}
