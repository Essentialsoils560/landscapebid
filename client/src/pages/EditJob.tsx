import { useEffect } from "react";
import { useRoute, useLocation } from "wouter";
import { useForm, FormProvider } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useJob, useCreateJob, useUpdateJob, useDeleteJob, useCloneJob } from "@/hooks/use-jobs";
import { useCompanies } from "@/hooks/use-companies";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LineItemForm } from "@/components/LineItemForm";
import { ArrowLeft, Save, Trash2, Printer, Loader2, Copy } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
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

const costItemSchema = z.object({
  id: z.number().optional(),
  category: z.string().min(1, "Category required"),
  unitCost: z.coerce.number().min(0),
  quantity: z.coerce.number().min(0).default(1),
});

const lineItemSchema = z.object({
  id: z.number().optional(),
  description: z.string().min(1, "Description required"),
  quantity: z.coerce.number().min(0),
  markup: z.coerce.number().min(0),
  costItems: z.array(costItemSchema).default([]),
});

const formSchema = z.object({
  title: z.string().min(1, "Title is required"),
  clientName: z.string().min(1, "Client name is required"),
  status: z.string().default("draft"),
  lineItems: z.array(lineItemSchema).default([]),
});

type FormValues = z.infer<typeof formSchema>;

export default function EditJob() {
  const [match, params] = useRoute("/jobs/:id");
  const [, setLocation] = useLocation();
  const isNew = params?.id === "new";
  const jobId = isNew ? 0 : parseInt(params!.id);

  const { data: job, isLoading: isJobLoading } = useJob(jobId);
  const { data: companiesList } = useCompanies();
  const createJob = useCreateJob();
  const updateJob = useUpdateJob();
  const deleteJob = useDeleteJob();
  const cloneJob = useCloneJob();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      clientName: "",
      status: "draft",
      lineItems: [],
    },
  });

  useEffect(() => {
    if (job) {
      form.reset({
        title: job.title,
        clientName: job.clientName,
        status: job.status,
        lineItems: job.lineItems?.map(item => ({
          id: item.id,
          description: item.description,
          quantity: Number(item.quantity),
          markup: Number(item.markup),
          costItems: item.costItems?.map(c => ({
            id: c.id,
            category: c.category,
            unitCost: Number(c.unitCost),
            quantity: Number(c.quantity) || 1,
          })) || [],
        })) || [],
      });
    }
  }, [job, form]);

  const onSubmit = async (data: FormValues) => {
    try {
      const payload = {
        title: data.title,
        clientName: data.clientName,
        status: data.status,
        lineItems: data.lineItems.map(item => ({
          description: item.description,
          quantity: String(item.quantity),
          markup: String(item.markup),
          costItems: item.costItems.map(c => ({
            category: c.category,
            unitCost: String(c.unitCost),
            quantity: String(c.quantity || 1),
          })),
        })),
      };

      if (isNew) {
        const newJob = await createJob.mutateAsync(payload);
        setLocation(`/jobs/${newJob.id}`);
      } else {
        await updateJob.mutateAsync({ id: jobId, ...payload });
      }
    } catch (error) {
      console.error(error);
    }
  };

  const handleDelete = async () => {
    try {
      await deleteJob.mutateAsync(jobId);
      setLocation("/");
    } catch (error) {
      console.error(error);
    }
  };

  const isSaving = createJob.isPending || updateJob.isPending;

  if (!isNew && isJobLoading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      <FormProvider {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)}>

          <header className="sticky top-0 z-30 bg-background/80 backdrop-blur-md border-b border-border/50">
            <div className="container max-w-5xl mx-auto px-4 py-4 flex justify-between items-center flex-wrap gap-2">
              <div className="flex items-center gap-4">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setLocation("/")}
                  data-testid="button-back"
                >
                  <ArrowLeft className="h-5 w-5" />
                </Button>
                <div>
                  <h1 className="text-xl font-display font-bold text-foreground">
                    {isNew ? "New Job" : "Edit Job"}
                  </h1>
                  <p className="text-xs text-muted-foreground">
                    {isNew ? "Create a new estimate" : `ID: #${jobId}`}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {!isNew && (
                  <>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button type="button" variant="ghost" size="icon" className="text-muted-foreground" data-testid="button-delete-job">
                          <Trash2 className="h-5 w-5" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete this job?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This action cannot be undone. This will permanently delete the job and all its line items.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={handleDelete}>
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>

                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        cloneJob.mutate(jobId, {
                          onSuccess: (clonedJob) => {
                            setLocation(`/jobs/${clonedJob.id}`);
                          },
                        });
                      }}
                      disabled={cloneJob.isPending}
                      className="gap-2"
                      data-testid="button-clone-job"
                    >
                      {cloneJob.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Copy className="h-4 w-4" />}
                      Clone Quote
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => window.print()}
                      className="hidden sm:flex gap-2"
                      data-testid="button-print"
                    >
                      <Printer className="h-4 w-4" />
                      Print View
                    </Button>
                  </>
                )}

                <Button
                  type="submit"
                  disabled={isSaving}
                  className="gap-2 min-w-[120px]"
                  data-testid="button-save-job"
                >
                  {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  {isNew ? "Create Job" : "Save Changes"}
                </Button>
              </div>
            </div>
          </header>

          <main className="container max-w-5xl mx-auto px-4 py-8 space-y-8">

            <Card>
              <CardContent className="p-6">
                <div className="grid md:grid-cols-2 gap-6">
                  <FormField
                    control={form.control}
                    name="title"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Job Title</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. Backyard Renovation" {...field} className="text-lg font-medium" data-testid="input-job-title" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="clientName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Client / Company</FormLabel>
                          <div className="flex gap-2">
                            <FormControl>
                              <Input placeholder="Client Name" {...field} data-testid="input-client-name" />
                            </FormControl>
                            {companiesList && companiesList.length > 0 && (
                              <Select
                                onValueChange={(val) => {
                                  const company = companiesList.find(c => c.id === parseInt(val));
                                  if (company) {
                                    field.onChange(company.name);
                                  }
                                }}
                                value=""
                              >
                                <SelectTrigger className="w-auto shrink-0" data-testid="select-company">
                                  <SelectValue placeholder="Pick..." />
                                </SelectTrigger>
                                <SelectContent>
                                  {companiesList.map(c => (
                                    <SelectItem key={c.id} value={String(c.id)} data-testid={`option-company-${c.id}`}>
                                      {c.name}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            )}
                          </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="status"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Status</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value} value={field.value}>
                            <FormControl>
                              <SelectTrigger data-testid="select-status">
                                <SelectValue placeholder="Select status" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="draft">Draft</SelectItem>
                              <SelectItem value="sent">Sent</SelectItem>
                              <SelectItem value="accepted">Accepted</SelectItem>
                              <SelectItem value="declined">Declined</SelectItem>
                              <SelectItem value="closed/lost">Closed / Lost</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            <LineItemForm />

          </main>
        </form>
      </FormProvider>

      <style>{`
        @media print {
          header, button, nav, .no-print { display: none !important; }
          body { background: white; color: black; }
          .container { max-width: 100%; padding: 0; }
          input { border: none; background: transparent; }
        }
      `}</style>
    </div>
  );
}
