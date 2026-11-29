"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, Lock, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { loginAction } from "@/actions/auth";
import { CashDropLogo } from "@/components/brand/cashdrop-logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface LoginFormProps {
  nextPath: string;
}

export function LoginForm({ nextPath }: LoginFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    startTransition(async () => {
      const result = await loginAction({ email, password });
      if (!result.ok) {
        toast.error(result.error || "Sign-in failed.");
        return;
      }
      toast.success("Authenticated. Opening Admin Vault...");
      const safeTarget =
        nextPath.startsWith("/admin") ? nextPath : "/admin";
      router.push(safeTarget);
      router.refresh();
    });
  }

  return (
    <Card className="w-full max-w-md border-slate-200/80 shadow-lg">
      <CardHeader className="space-y-2 pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CashDropLogo className="size-8 shrink-0" />
            <Badge variant="secondary" className="gap-1.5 font-medium">
              <ShieldCheck className="size-3.5 text-emerald-600" />
              Single-Admin Vault
            </Badge>
          </div>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/">
              <ArrowLeft className="size-3.5" />
              Public Store
            </Link>
          </Button>
        </div>
        <CardTitle className="text-xl font-bold tracking-tight">
          Admin Operations Sign In
        </CardTitle>
        <CardDescription>
          Authorized operator access for loan disbursement, PDF receipts, and
          thrift store inventory.
        </CardDescription>
      </CardHeader>

      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="admin-email">Operator Email</Label>
            <Input
              id="admin-email"
              type="email"
              autoComplete="email"
              placeholder="admin@campusvault.lk"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={isPending}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="admin-password">Password</Label>
            <Input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              disabled={isPending}
            />
          </div>
        </CardContent>

        <CardFooter className="flex flex-col gap-3 pt-4">
          <Button type="submit" className="w-full" size="lg" disabled={isPending}>
            {isPending ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Verifying Session...
              </>
            ) : (
              <>
                <Lock className="size-4" />
                Sign In to Dashboard
              </>
            )}
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            Protected with HttpOnly JWT cookies and brute-force rate limiting.
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
