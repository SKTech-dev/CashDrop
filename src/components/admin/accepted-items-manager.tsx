"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Eye,
  EyeOff,
  Loader2,
  Pencil,
  Plus,
  RotateCcw,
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import type { AcceptedItemDTO } from "@/db/queries";
import {
  ACCEPTED_ITEM_CATEGORIES,
  DEFAULT_ACCEPTED_ITEM_IMAGE,
} from "@/lib/default-accepted-items";
import { compressImageToJpeg } from "@/lib/image-compress";
import {
  calculatePlanA,
  formatLkr,
  MIN_ASSET_VALUE_LKR,
} from "@/lib/pricing";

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
  const [estimatedValue, setEstimatedValue] = useState("5000");
  const [conditionNotes, setConditionNotes] = useState("");
  const [imageUrl, setImageUrl] = useState<string>(DEFAULT_ACCEPTED_ITEM_IMAGE);
  const [imageSizeKb, setImageSizeKb] = useState<number | null>(null);
  const [compressing, setCompressing] = useState(false);

  // Delete confirmation dialog state
  const [deleteTarget, setDeleteTarget] = useState<AcceptedItemDTO | null>(
    null
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return items;
    }
    return items.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.conditionNotes.toLowerCase().includes(q)
    );
  }, [items, searchQuery]);

  const pendingPhotosCount = useMemo(
    () =>
      items.filter((item) => item.imageUrl === DEFAULT_ACCEPTED_ITEM_IMAGE)
        .length,
    [items]
  );

  function openAddDialog() {
    setEditingItem(null);
    setName("");
    setCategory(ACCEPTED_ITEM_CATEGORIES[0]);
    setEstimatedValue("5000");
    setConditionNotes("");
    setImageUrl(DEFAULT_ACCEPTED_ITEM_IMAGE);
    setImageSizeKb(null);
    setDialogOpen(true);
  }

  function openEditDialog(item: AcceptedItemDTO) {
    setEditingItem(item);
    setName(item.name);
    setCategory(item.category);
    setEstimatedValue(String(item.estimatedValue));
    setConditionNotes(item.conditionNotes);
    setImageUrl(item.imageUrl || DEFAULT_ACCEPTED_ITEM_IMAGE);
    setImageSizeKb(null);
    setDialogOpen(true);
  }

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) {
      return;
    }
    setCompressing(true);
    try {
      const compressed = await compressImageToJpeg(file);
      setImageUrl(compressed.dataUrl);
      setImageSizeKb(compressed.sizeKb);
      toast.success(`Photo compressed (${compressed.sizeKb} KB JPEG).`);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to process image."
      );
    } finally {
      setCompressing(false);
    }
  }

  function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!dbConfigured) {
      toast.error("Database is not configured.");
      return;
    }

    const parsedValue = Number.parseInt(estimatedValue, 10);
    startTransition(async () => {
      const res = editingItem
        ? await updateAcceptedItemAction({
            id: editingItem.id,
            name,
            category,
            estimatedValue: parsedValue,
            conditionNotes,
            imageUrl,
            isActive: editingItem.isActive,
          })
        : await createAcceptedItemAction({
            name,
            category,
            estimatedValue: parsedValue,
            conditionNotes,
            imageUrl,
            isActive: true,
          });

      if (!res.ok) {
        toast.error(res.error);
        return;
      }

      toast.success(
        editingItem
          ? `Updated "${res.data.name}" in Price Guide.`
          : `Added "${res.data.name}" to Price Guide.`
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
      toast.success(`Removed "${target.name}" from Price Guide.`);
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
      toast.success(`Loaded ${res.data} default UoM items into Price Guide.`);
      router.refresh();
    });
  }

  return (
    <Card className="border-slate-200/90 bg-white">
      <CardHeader className="flex flex-col justify-between gap-4 border-b pb-4 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle className="text-lg font-bold">
              Accepted Items &amp; Price Guide
            </CardTitle>
            <Badge variant="secondary" className="font-mono text-xs">
              {items.length} Items
            </Badge>
            {pendingPhotosCount > 0 && (
              <Badge
                variant="outline"
                className="border-amber-300 text-[11px] text-amber-800"
              >
                {pendingPhotosCount} using default image
              </Badge>
            )}
          </div>
          <CardDescription className="text-xs">
            Manage the searchable UoM Price Guide shown on the homepage. Update
            exact LKR valuations or upload real reference photos anytime.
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
              Load Default UoM Items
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
            Add Price Guide Item
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 pt-5">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Filter catalog by item, category, or condition..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 text-sm"
          />
        </div>

        {filteredItems.length === 0 ? (
          <div className="rounded-lg border border-dashed py-10 text-center text-sm text-muted-foreground">
            {items.length === 0
              ? 'No items in Price Guide yet. Click "Load Default UoM Items" or "Add Price Guide Item".'
              : "No catalog items match your filter."}
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/70">
                  <TableHead>Item &amp; Reference Photo</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead className="text-right">Standard Value</TableHead>
                  <TableHead className="text-right">Plan A Cash</TableHead>
                  <TableHead>Visibility</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredItems.map((item) => {
                  const isDefaultImg =
                    item.imageUrl === DEFAULT_ACCEPTED_ITEM_IMAGE;
                  const planACash = calculatePlanA(
                    Math.max(MIN_ASSET_VALUE_LKR, item.estimatedValue),
                    7
                  ).principal;

                  return (
                    <TableRow key={item.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={item.imageUrl || DEFAULT_ACCEPTED_ITEM_IMAGE}
                            alt={item.name}
                            className="size-11 shrink-0 rounded-md border bg-slate-100 object-cover"
                          />
                          <div className="min-w-[180px]">
                            <div className="flex items-center gap-1.5">
                              <p className="font-medium text-slate-900">
                                {item.name}
                              </p>
                              {isDefaultImg && (
                                <Badge
                                  variant="outline"
                                  className="text-[10px] text-amber-700"
                                >
                                  Default Img
                                </Badge>
                              )}
                            </div>
                            <p className="line-clamp-1 text-xs text-muted-foreground">
                              {item.conditionNotes}
                            </p>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell>
                        <Badge variant="secondary" className="text-xs">
                          {item.category}
                        </Badge>
                      </TableCell>

                      <TableCell className="text-right font-mono text-sm font-bold text-slate-900">
                        {formatLkr(item.estimatedValue)}
                      </TableCell>

                      <TableCell className="text-right font-mono text-xs font-semibold text-emerald-700">
                        {formatLkr(planACash)}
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
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>

      {/* Add / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingItem ? "Edit Price Guide Item" : "Add Price Guide Item"}
            </DialogTitle>
            <DialogDescription>
              Set the exact standard valuation (min LKR {MIN_ASSET_VALUE_LKR})
              and optionally upload a reference photo.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="catalog-name">Item Name / Model</Label>
              <Input
                id="catalog-name"
                placeholder="e.g. Casio fx-991EX Scientific Calculator"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="catalog-category">Category</Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger id="catalog-category" className="w-full">
                    <SelectValue placeholder="Choose category" />
                  </SelectTrigger>
                  <SelectContent>
                    {ACCEPTED_ITEM_CATEGORIES.map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {cat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="catalog-value">Exact Standard Value (LKR)</Label>
                <Input
                  id="catalog-value"
                  type="number"
                  min={MIN_ASSET_VALUE_LKR}
                  step={100}
                  value={estimatedValue}
                  onChange={(e) => setEstimatedValue(e.target.value)}
                  className="font-mono font-semibold"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="catalog-condition">Condition Requirement</Label>
              <Textarea
                id="catalog-condition"
                rows={2}
                placeholder="Original only, working display & buttons, with slide cover..."
                value={conditionNotes}
                onChange={(e) => setConditionNotes(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="catalog-photo">
                  Reference Photo (Optional — defaults to standard image)
                </Label>
                {imageSizeKb !== null && (
                  <Badge variant="outline" className="font-mono text-xs">
                    {imageSizeKb} KB JPEG
                  </Badge>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Input
                  id="catalog-photo"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePhotoUpload}
                  disabled={compressing}
                />
                {imageUrl !== DEFAULT_ACCEPTED_ITEM_IMAGE && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setImageUrl(DEFAULT_ACCEPTED_ITEM_IMAGE);
                      setImageSizeKb(null);
                    }}
                  >
                    <RotateCcw className="size-3.5" />
                    Reset
                  </Button>
                )}
              </div>
              <div className="relative h-28 w-full overflow-hidden rounded-lg border bg-slate-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imageUrl || DEFAULT_ACCEPTED_ITEM_IMAGE}
                  alt="Catalog item preview"
                  className="h-full w-full object-contain"
                />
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
              <Button type="submit" disabled={isPending || compressing}>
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
              This permanently removes the item from the public Price Guide. You
              can also use the eye icon to hide it temporarily instead.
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
