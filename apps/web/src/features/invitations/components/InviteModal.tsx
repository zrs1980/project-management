import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { format } from 'date-fns';
import { Mail, Trash2, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  useInvitations,
  useCreateInvitation,
  useRevokeInvitation,
} from '../hooks/useInvitations';
import { useToast } from '@/components/ui/use-toast';
import { Role } from '@repo/types';
import type { CreateInvitationDto } from '../hooks/useInvitations';

const inviteSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  role: z.nativeEnum(Role),
  projectId: z.string().optional(),
});

type InviteFormValues = z.infer<typeof inviteSchema>;

const CUSTOMER_ROLES = [
  { value: Role.CUSTOMER_ADMIN, label: 'Customer Admin' },
  { value: Role.CUSTOMER_MEMBER, label: 'Customer Member' },
  { value: Role.GUEST, label: 'Guest' },
  { value: Role.INTERNAL_CONSULTANT, label: 'Internal Consultant' },
  { value: Role.PROJECT_MANAGER, label: 'Project Manager' },
];

interface InviteModalProps {
  orgId: string;
  open: boolean;
  onClose: () => void;
}

export function InviteModal({ orgId, open, onClose }: InviteModalProps) {
  const { data: invitations, isLoading } = useInvitations(orgId);
  const createMutation = useCreateInvitation(orgId);
  const revokeMutation = useRevokeInvitation(orgId);
  const { toast } = useToast();

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<InviteFormValues>({
    resolver: zodResolver(inviteSchema),
    defaultValues: { role: Role.CUSTOMER_MEMBER },
  });

  const pendingInvitations = invitations?.filter((inv) => !inv.usedAt) ?? [];

  async function onSubmit(data: InviteFormValues) {
    try {
      await createMutation.mutateAsync(data as CreateInvitationDto);
      toast({
        title: 'Invitation sent',
        description: `An invitation has been sent to ${data.email}.`,
      });
      reset();
    } catch {
      toast({
        title: 'Error',
        description: 'Failed to send invitation. Please try again.',
        variant: 'destructive',
      });
    }
  }

  async function handleRevoke(invitationId: string, email: string) {
    try {
      await revokeMutation.mutateAsync(invitationId);
      toast({ title: 'Invitation revoked', description: `The invitation for ${email} has been revoked.` });
    } catch {
      toast({ title: 'Error', description: 'Failed to revoke invitation.', variant: 'destructive' });
    }
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Invite Member</DialogTitle>
          <DialogDescription>
            Send an email invitation to add a new member to this organization.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="invite-email">Email Address</Label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                id="invite-email"
                type="email"
                placeholder="colleague@company.com"
                className="pl-9"
                {...register('email')}
              />
            </div>
            {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
          </div>

          <div className="space-y-2">
            <Label>Role</Label>
            <Controller
              control={control}
              name="role"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CUSTOMER_ROLES.map((r) => (
                      <SelectItem key={r.value} value={r.value}>
                        {r.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={createMutation.isPending}>
              {createMutation.isPending ? 'Sending...' : 'Send Invitation'}
            </Button>
          </DialogFooter>
        </form>

        {/* Pending invitations */}
        {(isLoading || pendingInvitations.length > 0) && (
          <>
            <Separator />
            <div>
              <p className="text-sm font-medium mb-3">Pending Invitations</p>
              {isLoading ? (
                <div className="space-y-2">
                  <Skeleton className="h-10" />
                  <Skeleton className="h-10" />
                </div>
              ) : (
                <div className="space-y-2">
                  {pendingInvitations.map((inv) => (
                    <div
                      key={inv.id}
                      className="flex items-center justify-between rounded-md border px-3 py-2"
                    >
                      <div>
                        <p className="text-sm font-medium">{inv.email}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <Badge variant="secondary" className="text-xs h-4 px-1">
                            {inv.role.replace(/_/g, ' ')}
                          </Badge>
                          <span className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Clock className="h-3 w-3" />
                            Expires {format(new Date(inv.expiresAt), 'MMM d')}
                          </span>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-destructive hover:text-destructive hover:bg-destructive/10"
                        onClick={() => handleRevoke(inv.id, inv.email)}
                        disabled={revokeMutation.isPending}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
