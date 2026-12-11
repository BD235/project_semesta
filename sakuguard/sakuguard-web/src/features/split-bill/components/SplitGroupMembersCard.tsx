import { useMutation, useQueryClient } from '@tanstack/react-query';
import { UserPlus } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/shared/components/ui/badge';
import { Button } from '@/shared/components/ui/button';
import { Card, CardContent } from '@/shared/components/ui/card';
import { Input } from '@/shared/components/ui/input';
import { supabase } from '@/shared/lib/supabase';

interface SplitMemberRow {
  id: string;
  display_name: string;
  is_self: boolean;
}

interface SplitGroupMembersCardProps {
  groupId: string;
  members: SplitMemberRow[];
}

export function SplitGroupMembersCard({
  groupId,
  members,
}: SplitGroupMembersCardProps) {
  const queryClient = useQueryClient();
  const [newMemberName, setNewMemberName] = useState('');

  const addMemberMutation = useMutation({
    mutationFn: async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.user) throw new Error('Sesi tidak valid');

      const { error: mErr } = await supabase.from('split_members').insert({
        user_id: session.user.id,
        group_id: groupId,
        display_name: newMemberName.trim(),
        is_self: false,
      });
      if (mErr) throw mErr;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['split-group-detail', groupId],
      });
      setNewMemberName('');
    },
  });

  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-bold text-zinc-900">
              Anggota Patungan ({members.length} orang)
            </h2>
            <p className="text-xs text-zinc-500">
              Tepat satu anggota ditandai sebagai `is_self = true` (Anda).
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (newMemberName.trim().length >= 2) {
                addMemberMutation.mutate();
              }
            }}
            className="flex items-center gap-2"
          >
            <Input
              type="text"
              value={newMemberName}
              onChange={(e) => setNewMemberName(e.target.value)}
              placeholder="Nama teman..."
              className="w-44"
            />
            <Button
              type="submit"
              variant="default"
              size="sm"
              disabled={addMemberMutation.isPending}
            >
              <UserPlus className="h-3.5 w-3.5" />
              Tambah Teman
            </Button>
          </form>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {members.map((member) => (
            <Badge
              key={member.id}
              variant={member.is_self ? 'success' : 'default'}
              className="px-3 py-1.5 text-xs"
            >
              {member.display_name} {member.is_self ? '(Anda)' : ''}
            </Badge>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
