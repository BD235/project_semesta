import { zodResolver } from '@hookform/resolvers/zod';
import { createFileRoute, redirect, useNavigate } from '@tanstack/react-router';
import { KeyRound, Lock, LogIn, Mail, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Badge } from '@/shared/components/ui/badge';
import { Button } from '@/shared/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card';
import { Input, Label } from '@/shared/components/ui/input';
import { supabase } from '@/shared/lib/supabase';

const loginSchema = z.object({
  email: z.string().email('Masukkan alamat email yang valid'),
  password: z.string().min(8, 'Kata sandi minimal 8 karakter'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export const Route = createFileRoute('/login')({
  beforeLoad: async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (session?.user) {
      throw redirect({ to: '/dashboard' });
    }
  },
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const [authError, setAuthError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: 'bdicky@sakuguard.local',
      password: '',
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setAuthError(null);

    const { error } = await supabase.auth.signInWithPassword({
      email: values.email,
      password: values.password,
    });

    if (error) {
      setAuthError(error.message);
      return;
    }

    await navigate({ to: '/dashboard' });
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-50/80 px-4 py-12">
      <Card className="w-full max-w-md border-zinc-200/90 shadow-sm">
        <CardHeader className="items-center pb-4 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-xs">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <Badge variant="success" className="mb-1.5">
            <KeyRound className="h-3 w-3" />
            Single-User Personal Vault
          </Badge>
          <CardTitle className="text-xl font-bold tracking-tight text-zinc-950">
            Brankas Pribadi SakuGuard
          </CardTitle>
          <CardDescription className="text-xs text-zinc-500">
            Personal Financial Operating System v3 — Akses Khusus Pemilik
            Tunggal
          </CardDescription>
        </CardHeader>

        <CardContent>
          {authError && (
            <div
              role="alert"
              className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
            >
              {authError}
            </div>
          )}

          <form
            onSubmit={handleSubmit(onSubmit)}
            className="space-y-4"
            noValidate
          >
            <div>
              <Label htmlFor="email">Email Pemilik</Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-zinc-400" />
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="bdicky@sakuguard.local"
                  className="pl-9"
                  {...register('email')}
                />
              </div>
              {errors.email && (
                <p className="mt-1 text-xs text-rose-600">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="password">Kata Sandi (Min. 8 Karakter)</Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-zinc-400" />
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="Masukkan kata sandi pemilik"
                  className="pl-9"
                  {...register('password')}
                />
              </div>
              {errors.password && (
                <p className="mt-1 text-xs text-rose-600">
                  {errors.password.message}
                </p>
              )}
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={isSubmitting}
              className="w-full"
            >
              <LogIn className="h-4 w-4" />
              {isSubmitting ? 'Memverifikasi...' : 'Masuk ke Brankas Pribadi'}
            </Button>
          </form>
        </CardContent>

        <CardFooter className="flex-col border-t border-zinc-100 pt-4 text-center">
          <p className="text-[11px] text-zinc-400">
            Pendaftaran publik dinonaktifkan (<code>enable_signup = false</code>
            ). Hanya akun pemilik tunggal yang diizinkan masuk.
          </p>
        </CardFooter>
      </Card>
    </main>
  );
}
