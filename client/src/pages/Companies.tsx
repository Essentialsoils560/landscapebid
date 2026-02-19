import { useState } from "react";
import { useLocation } from "wouter";
import { useCompanies, useCreateCompany, useUpdateCompany, useDeleteCompany } from "@/hooks/use-companies";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ArrowLeft, Plus, Trash2, Pencil, Building2, Loader2, Search, Phone, Mail, MapPin, User } from "lucide-react";
import { type Company } from "@shared/schema";

function CompanyForm({
  company,
  onSave,
  onCancel,
  isSaving,
}: {
  company?: Company;
  onSave: (data: any) => void;
  onCancel: () => void;
  isSaving: boolean;
}) {
  const [name, setName] = useState(company?.name || "");
  const [contactName, setContactName] = useState(company?.contactName || "");
  const [phone, setPhone] = useState(company?.phone || "");
  const [email, setEmail] = useState(company?.email || "");
  const [address, setAddress] = useState(company?.address || "");
  const [city, setCity] = useState(company?.city || "");
  const [state, setState] = useState(company?.state || "");
  const [zip, setZip] = useState(company?.zip || "");
  const [notes, setNotes] = useState(company?.notes || "");

  const handleSubmit = () => {
    if (!name.trim()) return;
    onSave({
      name: name.trim(),
      contactName: contactName.trim(),
      phone: phone.trim(),
      email: email.trim(),
      address: address.trim(),
      city: city.trim(),
      state: state.trim(),
      zip: zip.trim(),
      notes: notes.trim(),
    });
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="text-xs font-medium text-muted-foreground mb-1 block">Company Name *</label>
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Smith Residence, ABC Corp"
          data-testid="input-company-name"
        />
      </div>
      <div>
        <label className="text-xs font-medium text-muted-foreground mb-1 block">Contact Person</label>
        <Input
          value={contactName}
          onChange={(e) => setContactName(e.target.value)}
          placeholder="e.g. John Smith"
          data-testid="input-company-contact"
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-xs font-medium text-muted-foreground mb-1 block">Phone</label>
          <Input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="(555) 123-4567"
            data-testid="input-company-phone"
          />
        </div>
        <div>
          <label className="text-xs font-medium text-muted-foreground mb-1 block">Email</label>
          <Input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="john@example.com"
            data-testid="input-company-email"
          />
        </div>
      </div>
      <div>
        <label className="text-xs font-medium text-muted-foreground mb-1 block">Address</label>
        <Input
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="123 Main St"
          data-testid="input-company-address"
        />
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div>
          <label className="text-xs font-medium text-muted-foreground mb-1 block">City</label>
          <Input
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="City"
            data-testid="input-company-city"
          />
        </div>
        <div>
          <label className="text-xs font-medium text-muted-foreground mb-1 block">State</label>
          <Input
            value={state}
            onChange={(e) => setState(e.target.value)}
            placeholder="ST"
            data-testid="input-company-state"
          />
        </div>
        <div>
          <label className="text-xs font-medium text-muted-foreground mb-1 block">ZIP</label>
          <Input
            value={zip}
            onChange={(e) => setZip(e.target.value)}
            placeholder="12345"
            data-testid="input-company-zip"
          />
        </div>
      </div>
      <div>
        <label className="text-xs font-medium text-muted-foreground mb-1 block">Notes</label>
        <Textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Any notes about this client..."
          className="resize-none text-sm"
          rows={3}
          data-testid="input-company-notes"
        />
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onCancel} data-testid="button-cancel-company">
          Cancel
        </Button>
        <Button
          type="button"
          onClick={handleSubmit}
          disabled={!name.trim() || isSaving}
          data-testid="button-save-company"
        >
          {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
          {company ? "Save Changes" : "Add Company"}
        </Button>
      </div>
    </div>
  );
}

export default function Companies() {
  const [, setLocation] = useLocation();
  const { data: companyList, isLoading } = useCompanies();
  const createCompany = useCreateCompany();
  const updateCompany = useUpdateCompany();
  const deleteCompany = useDeleteCompany();
  const [editingCompany, setEditingCompany] = useState<Company | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const handleCreate = async (data: any) => {
    await createCompany.mutateAsync(data);
    setIsCreating(false);
  };

  const handleUpdate = async (data: any) => {
    if (!editingCompany) return;
    await updateCompany.mutateAsync({ id: editingCompany.id, ...data });
    setEditingCompany(null);
  };

  const handleDelete = async (id: number) => {
    await deleteCompany.mutateAsync(id);
  };

  const filtered = companyList?.filter(c =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (c.contactName || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
    (c.email || "").toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (isLoading) {
    return (
      <div className="container max-w-4xl mx-auto py-10 px-4 space-y-4">
        <Skeleton className="h-10 w-48" />
        {[1, 2, 3].map(i => <Skeleton key={i} className="h-20 rounded-xl" />)}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      <header className="sticky top-0 z-30 bg-background/80 backdrop-blur-md border-b border-border/50">
        <div className="container max-w-4xl mx-auto px-4 py-4 flex justify-between items-center flex-wrap gap-2">
          <div className="flex items-center gap-4">
            <Button type="button" variant="ghost" size="icon" onClick={() => setLocation("/")} data-testid="button-back-companies">
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-xl font-display font-bold text-foreground flex items-center gap-2">
                <Building2 className="h-5 w-5 text-primary" />
                Company Database
              </h1>
              <p className="text-xs text-muted-foreground">Manage your clients and companies</p>
            </div>
          </div>
          <Button onClick={() => setIsCreating(true)} size="sm" data-testid="button-new-company">
            <Plus className="h-4 w-4 mr-2" />
            New Company
          </Button>
        </div>
      </header>

      <main className="container max-w-4xl mx-auto px-4 py-8 space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search companies..."
            className="pl-10 bg-muted/50 border-transparent focus:bg-background transition-colors"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            data-testid="input-search-companies"
          />
        </div>

        {companyList && companyList.length === 0 && (
          <div className="text-center py-20 bg-muted/30 rounded-3xl border-2 border-dashed border-muted">
            <div className="mx-auto h-16 w-16 bg-muted rounded-full flex items-center justify-center mb-4">
              <Building2 className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium text-foreground">No companies yet</h3>
            <p className="text-muted-foreground mt-1 max-w-sm mx-auto">
              Add your clients and companies to quickly select them when creating bids.
            </p>
            <Button variant="outline" className="mt-4" onClick={() => setIsCreating(true)}>
              Add Your First Company
            </Button>
          </div>
        )}

        <div className="space-y-2">
          {filtered?.map(company => (
            <Card key={company.id} className="hover-elevate overflow-visible" data-testid={`card-company-${company.id}`}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-foreground" data-testid={`text-company-name-${company.id}`}>
                        {company.name}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      {company.contactName && (
                        <span className="flex items-center gap-1">
                          <User className="h-3 w-3" />
                          {company.contactName}
                        </span>
                      )}
                      {company.phone && (
                        <span className="flex items-center gap-1">
                          <Phone className="h-3 w-3" />
                          {company.phone}
                        </span>
                      )}
                      {company.email && (
                        <span className="flex items-center gap-1">
                          <Mail className="h-3 w-3" />
                          {company.email}
                        </span>
                      )}
                      {(company.city || company.state) && (
                        <span className="flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          {[company.city, company.state].filter(Boolean).join(", ")}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => setEditingCompany(company)}
                      data-testid={`button-edit-company-${company.id}`}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button type="button" variant="ghost" size="icon" className="text-muted-foreground" data-testid={`button-delete-company-${company.id}`}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete "{company.name}"?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This will remove this company from your database. Existing jobs won't be affected.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleDelete(company.id)}>
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </main>

      <Dialog open={isCreating} onOpenChange={setIsCreating}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Add New Company</DialogTitle>
          </DialogHeader>
          <CompanyForm
            onSave={handleCreate}
            onCancel={() => setIsCreating(false)}
            isSaving={createCompany.isPending}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={!!editingCompany} onOpenChange={(open) => !open && setEditingCompany(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Company</DialogTitle>
          </DialogHeader>
          {editingCompany && (
            <CompanyForm
              company={editingCompany}
              onSave={handleUpdate}
              onCancel={() => setEditingCompany(null)}
              isSaving={updateCompany.isPending}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
