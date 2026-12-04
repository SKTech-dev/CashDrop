"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Eye,
  EyeOff,
  Loader2,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  createAcceptedItemAction,
  deleteAcceptedItemAction,
  seedDefaultAcceptedItemsAction,
  toggleAcceptedItemActiveAction,
  updateAcceptedItemAction,
} from "@/actions/accepted-items";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { AcceptedItemDTO } from "@/db/queries";
import { ACCEPTED_ITEM_CATEGORIES } from "@/lib/default-accepted-items";

interface AcceptedItemsManagerProps {
  items: AcceptedItemDTO[];
  dbConfigured: boolean;
}

export function AcceptedItemsManager({
  items,
  dbConfigured,
}: AcceptedItemsManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [searchQuery, setSearchQuery] = useState("");

  // Add / Edit dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<AcceptedItemDTO | null>(null);
  const [name, setName] = useState("");
  const [category, setCategory] = useState<string>(ACCEPTED_ITEM_CATEGORIES[0]);

  // Delete confirmation dialog state
  const [deleteTarget, setDeleteTarget] = useState<AcceptedItemDTO | null>(
    null
  );

  const categorySuggestions = useMemo(() => {
    const merged = new Set<string>(ACCEPTED_ITEM_CATEGORIES);
    for (const item of items) {
      merged.add(item.category);
    }
    return Array.from(merged);
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return items;
    }
    return items.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    );
  }, [items, searchQuery]);

  function openAddDialog() {
    setEditingItem(null);
    setName("");
    setCategory(categorySuggestions[0] ?? ACCEPTED_ITEM_CATEGORIES[0]);
    setDialogOpen(true);
  }

  function openEditDialog(item: AcceptedItemDTO) {
    setEditingItem(item);
    setName(item.name);
    setCategory(item.category);
    setDialogOpen(true);
  }

  function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!dbConfigured) {
      toast.error("Database is not configured.");
      return;
    }

    startTransition(async () => {
      const res = editingItem
        ? await updateAcceptedItemAction({
            id: editingItem.id,
            name,
            category,
            isActive: editingItem.isActive,
          })
        : await createAcceptedItemAction({
            name,
            category,
            isActive: true,
          });

      if (!res.ok) {
        toast.error(res.error);
        return;
      }

      toast.success(
        editingItem
          ? `Updated "${res.data.name}".`
          : `Added "${res.data.name}" to Accepted Items.`
      );
      setDialogOpen(false);
      router.refresh();
    });
  }

  function handleToggleActive(item: AcceptedItemDTO) {
    startTransition(async () => {
      const res = await toggleAcceptedItemActiveAction({
        id: item.id,
        isActive: !item.isActive,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(
        res.data.isActive
          ? `"${item.name}" is now visible on homepage.`
          : `"${item.name}" hidden from homepage.`
      );
      router.refresh();
    });
  }

  function handleDelete() {
    if (!deleteTarget) {
      return;
    }
    const target = deleteTarget;
    startTransition(async () => {
      const res = await deleteAcceptedItemAction({ id: target.id });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(`Removed "${target.name}".`);
      setDeleteTarget(null);
      router.refresh();
    });
  }

  function handleSeedDefaults() {
    startTransition(async () => {
      const res = await seedDefaultAcceptedItemsAction();
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(`Loaded ${res.data} starter item types.`);
      router.refresh();
    });
  }

  return (
    <Card className="border-slate-200/90 bg-white">
      <CardHeader className="flex flex-col justify-between gap-4 border-b pb-4 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle className="text-lg font-bold">
              Accepted Item Types
            </CardTitle>
            <Badge variant="secondary" className="font-mono text-xs">
              {items.length} Items
            </Badge>
          </div>
          <CardDescription className="text-xs">
            Keep a simple list of accepted item types and categories shown on
            the homepage. Prices are verified live from real market proof at
            handoff.
          </CardDescription>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {items.length === 0 && dbConfigured && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleSeedDefaults}
              disabled={isPending}
            >
              <Sparkles className="size-3.5" />
              Load Default List
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            onClick={openAddDialog}
            disabled={!dbConfigured}
            className="bg-slate-900 text-white hover:bg-slate-800"
          >
            <Plus className="size-4" />
            Add Item
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 pt-5">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Filter by item name or category..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 text-sm"
          />
        </div>

        {filteredItems.length === 0 ? (
          <div className="rounded-lg border border-dashed py-10 text-center text-sm text-muted-foreground">
            {items.length === 0
              ? 'No accepted items listed yet. Click "Load Default List" or "Add Item".'
              : "No accepted items match your search."}
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/70">
                  <TableHead>Item Name</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Visibility</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredItems.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium text-slate-900">
                      {item.name}
                    </TableCell>

                    <TableCell>
                      <Badge variant="secondary" className="text-xs">
                        {item.category}
                      </Badge>
                    </TableCell>

                    <TableCell>
                      <Badge
                        variant={item.isActive ? "default" : "outline"}
                        className={
                          item.isActive
                            ? "bg-emerald-600 text-white"
                            : "text-muted-foreground"
                        }
                      >
                        {item.isActive ? "Public" : "Hidden"}
                      </Badge>
                    </TableCell>

                    <TableCell>
                      <div className="flex justify-end gap-1">
                        <Button
                          type="button"
                          size="xs"
                          variant="outline"
                          onClick={() => openEditDialog(item)}
                          disabled={isPending}
                        >
                          <Pencil className="size-3.5" />
                          Edit
                        </Button>
                        <Button
                          type="button"
                          size="xs"
                          variant="ghost"
                          title={
                            item.isActive
                              ? "Hide from homepage"
                              : "Show on homepage"
                          }
                          onClick={() => handleToggleActive(item)}
                          disabled={isPending}
                        >
                          {item.isActive ? (
                            <EyeOff className="size-3.5" />
                          ) : (
                            <Eye className="size-3.5" />
                          )}
                        </Button>
                        <Button
                          type="button"
                          size="xs"
                          variant="ghost"
                          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                          title="Delete item"
                          onClick={() => setDeleteTarget(item)}
                          disabled={isPending}
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>

      {/* Add / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingItem ? "Edit Accepted Item" : "Add Accepted Item"}
            </DialogTitle>
            <DialogDescription>
              Add a general item type and category so students know what gear
              you accept.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="accepted-item-name">Item Name</Label>
              <Input
                id="accepted-item-name"
                placeholder="e.g. Wireless Earbuds, Surge-Protected Multiplugs"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="accepted-item-category">Category</Label>
              <Input
                id="accepted-item-category"
                placeholder="e.g. Audio, Tech & Power"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                required
              />
              <div className="flex flex-wrap gap-1.5 pt-1">
                {categorySuggestions.map((cat) => (
                  <Button
                    key={cat}
                    type="button"
                    size="xs"
                    variant={category === cat ? "default" : "outline"}
                    onClick={() => setCategory(cat)}
                    className={
                      category === cat
                        ? "bg-slate-900 text-white hover:bg-slate-800"
                        : ""
                    }
                  >
                    {cat}
                  </Button>
                ))}
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
                disabled={isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending && <Loader2 className="size-4 animate-spin" />}
                {editingItem ? "Save Changes" : "Add Item"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete AlertDialog */}
      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Remove &ldquo;{deleteTarget?.name}&rdquo;?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes this item type from the Accepted Items
              list. You can also use the eye icon to hide it temporarily.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isPending}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {isPending && <Loader2 className="size-4 animate-spin" />}
              Delete Item
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
