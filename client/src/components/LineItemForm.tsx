import { useFormContext, useFieldArray } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Trash2, Plus, Calculator, ChevronDown, ChevronRight, Tags, Library } from "lucide-react";
import { FormField, FormItem, FormControl, FormMessage } from "@/components/ui/form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState } from "react";
import { useCategories } from "@/hooks/use-categories";
import { useExpenses } from "@/hooks/use-expenses";

function CostItemsEditor({ lineItemIndex }: { lineItemIndex: number }) {
  const { control, watch } = useFormContext();
  const { fields, append, remove } = useFieldArray({
    control,
    name: `lineItems.${lineItemIndex}.costItems`,
  });
  const { data: expenses } = useExpenses();
  const watchedCostItems = watch(`lineItems.${lineItemIndex}.costItems`);

  return (
    <div className="pl-4 pr-4 pb-4 pt-3 space-y-2">
      <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
        <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Cost Breakdown</span>
        <div className="flex items-center gap-1">
          {expenses && expenses.length > 0 && (
            <Select
              onValueChange={(val) => {
                const exp = expenses.find(e => e.id === parseInt(val));
                if (exp) {
                  append({ category: exp.name, unitCost: Number(exp.defaultCost), quantity: 1 });
                }
              }}
              value=""
            >
              <SelectTrigger className="w-auto min-w-[140px] h-8 text-xs" data-testid={`select-expense-library-${lineItemIndex}`}>
                <div className="flex items-center gap-1.5">
                  <Library className="h-3 w-3" />
                  <SelectValue placeholder="From Library..." />
                </div>
              </SelectTrigger>
              <SelectContent>
                {(() => {
                  const grouped = expenses.reduce((groups, exp) => {
                    const group = exp.category || "Other";
                    if (!groups[group]) groups[group] = [];
                    groups[group].push(exp);
                    return groups;
                  }, {} as Record<string, typeof expenses>);

                  return Object.entries(grouped).map(([group, items]) => (
                    <div key={group}>
                      <div className="px-2 py-1 text-xs font-semibold text-muted-foreground">{group}</div>
                      {items.map(exp => (
                        <SelectItem key={exp.id} value={String(exp.id)} data-testid={`option-expense-${exp.id}`}>
                          <span className="flex items-center justify-between gap-4 w-full">
                            <span>{exp.name}</span>
                            <span className="text-muted-foreground tabular-nums">${Number(exp.defaultCost).toFixed(2)}</span>
                          </span>
                        </SelectItem>
                      ))}
                    </div>
                  ));
                })()}
              </SelectContent>
            </Select>
          )}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => append({ category: "", unitCost: 0, quantity: 1 })}
            className="text-xs gap-1 h-8"
            data-testid={`button-add-cost-${lineItemIndex}`}
          >
            <Plus className="h-3 w-3" />
            Add Cost
          </Button>
        </div>
      </div>

      {fields.length > 0 && (
        <div className="grid grid-cols-[1fr_70px_100px_90px_36px] gap-2 text-xs font-medium text-muted-foreground px-1 mb-1">
          <span>Item</span>
          <span className="text-right">Qty</span>
          <span className="text-right">Cost</span>
          <span className="text-right">Total</span>
          <span></span>
        </div>
      )}

      {fields.length === 0 && (
        <p className="text-xs text-muted-foreground italic py-2">
          No cost items yet. Pick from your library or add costs manually.
        </p>
      )}

      {fields.map((field, costIndex) => {
        const costQty = parseFloat(watchedCostItems?.[costIndex]?.quantity) || 0;
        const costUnit = parseFloat(watchedCostItems?.[costIndex]?.unitCost) || 0;
        const costTotal = costUnit * costQty;

        return (
          <div key={field.id} className="grid grid-cols-[1fr_70px_100px_90px_36px] gap-2 items-start">
            <FormField
              control={control}
              name={`lineItems.${lineItemIndex}.costItems.${costIndex}.category`}
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input
                      {...field}
                      placeholder="e.g. Material, Labor..."
                      className="text-sm"
                      data-testid={`input-cost-category-${lineItemIndex}-${costIndex}`}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={control}
              name={`lineItems.${lineItemIndex}.costItems.${costIndex}.quantity`}
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input
                      type="number"
                      step="1"
                      min="0"
                      placeholder="1"
                      className="text-right text-sm tabular-nums"
                      data-testid={`input-cost-qty-${lineItemIndex}-${costIndex}`}
                      value={field.value === 0 ? "" : field.value}
                      onChange={(e) => {
                        const val = e.target.value;
                        field.onChange(val === "" ? 0 : parseFloat(val));
                      }}
                      onBlur={field.onBlur}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={control}
              name={`lineItems.${lineItemIndex}.costItems.${costIndex}.unitCost`}
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="$0.00"
                      className="text-right text-sm tabular-nums"
                      data-testid={`input-cost-amount-${lineItemIndex}-${costIndex}`}
                      value={field.value === 0 ? "" : field.value}
                      onChange={(e) => {
                        const val = e.target.value;
                        field.onChange(val === "" ? 0 : parseFloat(val));
                      }}
                      onBlur={field.onBlur}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="flex items-center justify-end text-sm font-medium tabular-nums h-9 px-2" data-testid={`text-cost-total-${lineItemIndex}-${costIndex}`}>
              ${costTotal.toFixed(2)}
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => remove(costIndex)}
              className="text-muted-foreground"
              data-testid={`button-remove-cost-${lineItemIndex}-${costIndex}`}
            >
              <Trash2 className="h-3 w-3" />
            </Button>
          </div>
        );
      })}
    </div>
  );
}

export function LineItemForm() {
  const { control, watch, setValue } = useFormContext();
  const { fields, append, remove } = useFieldArray({
    control,
    name: "lineItems",
  });

  const { data: categories } = useCategories();
  const { data: expenses } = useExpenses();
  const [expandedItems, setExpandedItems] = useState<Set<number>>(new Set());

  const toggleExpand = (index: number) => {
    setExpandedItems(prev => {
      const next = new Set(prev);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  };

  const applyCategory = (lineItemIndex: number, categoryId: string) => {
    const cat = categories?.find(c => c.id === parseInt(categoryId));
    if (!cat) return;

    setValue(`lineItems.${lineItemIndex}.description`, cat.name);
    setValue(`lineItems.${lineItemIndex}.markup`, Number(cat.defaultMarkup));
    setValue(`lineItems.${lineItemIndex}.costItems`,
      cat.subCategories.map(sub => ({
        category: sub.label,
        unitCost: Number(sub.defaultCost),
        quantity: 1,
      }))
    );

    setExpandedItems(prev => new Set(prev).add(lineItemIndex));
  };

  const watchedItems = watch("lineItems");

  const calculateUnitCost = (index: number) => {
    const item = watchedItems?.[index];
    if (!item?.costItems) return 0;
    return item.costItems.reduce((sum: number, c: any) => {
      const cost = parseFloat(c.unitCost) || 0;
      const qty = parseFloat(c.quantity) || 0;
      return sum + cost * qty;
    }, 0);
  };

  const calculateItemTotal = (index: number) => {
    const item = watchedItems?.[index];
    if (!item) return 0;

    const qty = parseFloat(item.quantity) || 0;
    const unitCost = calculateUnitCost(index);
    const markup = parseFloat(item.markup) || 0;

    const unitPrice = unitCost * (1 + markup / 100);
    return qty * unitPrice;
  };

  const calculateGrandTotal = () => {
    return watchedItems?.reduce((_acc: number, _: any, index: number) => _acc + calculateItemTotal(index), 0) || 0;
  };

  const calculateGrandCost = () => {
    return watchedItems?.reduce((acc: number, item: any, i: number) => {
      const qty = parseFloat(item?.quantity) || 0;
      return acc + calculateUnitCost(i) * qty;
    }, 0) || 0;
  };

  return (
    <Card className="border-t-4 border-t-primary shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
        <CardTitle className="text-lg font-display flex items-center gap-2">
          <Calculator className="h-5 w-5 text-primary" />
          Line Items
        </CardTitle>
        <div className="flex items-center gap-2 flex-wrap">
          {categories && categories.length > 0 && (
            <Select
              onValueChange={(val) => {
                const newIndex = fields.length;
                append({ description: "", quantity: 1, markup: 20, costItems: [] });
                setTimeout(() => applyCategory(newIndex, val), 0);
              }}
              value=""
            >
              <SelectTrigger className="w-auto min-w-[160px]" data-testid="select-category-template">
                <div className="flex items-center gap-2 text-sm">
                  <Tags className="h-3.5 w-3.5" />
                  <SelectValue placeholder="From Template..." />
                </div>
              </SelectTrigger>
              <SelectContent>
                {categories.map(cat => (
                  <SelectItem key={cat.id} value={String(cat.id)} data-testid={`option-category-${cat.id}`}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <Button
            type="button"
            onClick={() => {
              const newIndex = fields.length;
              append({ description: "", quantity: 1, markup: 20, costItems: [{ category: "", unitCost: 0, quantity: 1 }] });
              setExpandedItems(prev => {
                const next = new Set(prev);
                next.add(newIndex);
                return next;
              });
            }}
            size="sm"
            data-testid="button-add-line-item"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Item
          </Button>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        {fields.length === 0 && (
          <div className="h-32 flex items-center justify-center text-muted-foreground border-dashed border-2 m-4 rounded-lg">
            No items yet. Pick a template or click "Add Item" to start building your bid.
          </div>
        )}
        <div className="divide-y">
          {fields.map((field, index) => {
            const unitCost = calculateUnitCost(index);
            const qty = parseFloat(watchedItems?.[index]?.quantity) || 0;
            const markup = parseFloat(watchedItems?.[index]?.markup) || 0;
            const totalCost = unitCost * qty;
            const totalMarkup = totalCost * (markup / 100);
            const itemTotal = calculateItemTotal(index);
            const isExpanded = expandedItems.has(index);

            return (
              <div key={field.id} className="group" data-testid={`line-item-${index}`}>
                <div className="px-4 py-3 space-y-3">
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => toggleExpand(index)}
                      className="shrink-0"
                      data-testid={`button-expand-${index}`}
                    >
                      {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                    </Button>

                    <div className="flex-1">
                      <FormField
                        control={control}
                        name={`lineItems.${index}.description`}
                        render={({ field: descField }) => (
                          <FormItem>
                            <label className="text-xs font-medium text-muted-foreground">Item</label>
                            <FormControl>
                              <Select
                                onValueChange={(val) => {
                                  descField.onChange(val);
                                  const cat = categories?.find(c => c.name === val);
                                  if (cat) {
                                    setValue(`lineItems.${index}.markup`, Number(cat.defaultMarkup));
                                    setValue(`lineItems.${index}.costItems`,
                                      cat.subCategories.map(sub => ({
                                        category: sub.label,
                                        unitCost: Number(sub.defaultCost),
                                        quantity: 1,
                                      }))
                                    );
                                    setExpandedItems(prev => new Set(prev).add(index));
                                  }
                                }}
                                value={descField.value || ""}
                              >
                                <SelectTrigger className="font-medium" data-testid={`select-item-${index}`}>
                                  <SelectValue placeholder="Select an item..." />
                                </SelectTrigger>
                                <SelectContent>
                                  {categories?.map(cat => (
                                    <SelectItem key={cat.id} value={cat.name} data-testid={`option-item-${cat.id}`}>
                                      {cat.name}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => remove(index)}
                      className="shrink-0 text-muted-foreground self-end mb-1"
                      data-testid={`button-remove-item-${index}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>

                  <div className="grid grid-cols-4 gap-3 ml-11 mr-10">
                    <FormField
                      control={control}
                      name={`lineItems.${index}.quantity`}
                      render={({ field }) => (
                        <FormItem>
                          <label className="text-xs font-medium text-muted-foreground">Quantity</label>
                          <FormControl>
                            <Input
                              type="number"
                              step="0.01"
                              min="0"
                              placeholder="0"
                              className="text-right tabular-nums"
                              data-testid={`input-quantity-${index}`}
                              value={field.value === 0 ? "" : field.value}
                              onChange={(e) => {
                                const val = e.target.value;
                                field.onChange(val === "" ? 0 : parseFloat(val));
                              }}
                              onBlur={field.onBlur}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div>
                      <label className="text-xs font-medium text-muted-foreground">Cost</label>
                      <div className="flex items-center justify-end text-sm font-medium tabular-nums h-9 px-3 border rounded-md bg-muted/30" data-testid={`text-unit-cost-${index}`}>
                        ${unitCost.toFixed(2)}
                      </div>
                    </div>

                    <FormField
                      control={control}
                      name={`lineItems.${index}.markup`}
                      render={({ field }) => (
                        <FormItem>
                          <label className="text-xs font-medium text-muted-foreground">Markup %</label>
                          <FormControl>
                            <Input
                              type="number"
                              step="1"
                              min="0"
                              placeholder="0"
                              className="text-right tabular-nums"
                              data-testid={`input-markup-${index}`}
                              value={field.value === 0 ? "" : field.value}
                              onChange={(e) => {
                                const val = e.target.value;
                                field.onChange(val === "" ? 0 : parseFloat(val));
                              }}
                              onBlur={field.onBlur}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div>
                      <label className="text-xs font-medium text-muted-foreground">Total Price</label>
                      <div className="flex items-center justify-end text-sm font-bold tabular-nums h-9 px-3 border rounded-md bg-primary/5" data-testid={`text-item-total-${index}`}>
                        {new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(itemTotal)}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3 ml-11 mr-10 text-xs tabular-nums">
                    <div className="text-right">
                      <span className="text-muted-foreground">Total Cost: </span>
                      <span className="font-medium" data-testid={`text-total-cost-${index}`}>
                        {new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(totalCost)}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-muted-foreground">Markup: </span>
                      <span className="font-medium text-primary" data-testid={`text-total-markup-${index}`}>
                        {new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(totalMarkup)}
                      </span>
                    </div>
                    <div></div>
                  </div>
                </div>

                {isExpanded && (
                  <div className="bg-muted/20 border-t ml-11 mr-10">
                    <CostItemsEditor lineItemIndex={index} />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="p-6 bg-muted/10 border-t space-y-2">
          <div className="flex justify-end gap-8 text-sm tabular-nums flex-wrap">
            <div className="text-right">
              <span className="text-muted-foreground text-xs block">Total Cost</span>
              <span className="font-medium" data-testid="text-grand-cost">
                {new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(calculateGrandCost())}
              </span>
            </div>
            <div className="text-right">
              <span className="text-muted-foreground text-xs block">Total Markup</span>
              <span className="font-medium text-primary" data-testid="text-grand-markup">
                {new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(calculateGrandTotal() - calculateGrandCost())}
              </span>
            </div>
            <div className="text-right">
              <span className="text-muted-foreground font-medium uppercase text-xs block tracking-wider">Estimated Total</span>
              <span className="text-2xl font-bold text-primary font-display tabular-nums" data-testid="text-grand-total">
                {new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(calculateGrandTotal())}
              </span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
