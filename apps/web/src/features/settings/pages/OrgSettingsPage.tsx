import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Building2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuthStore } from '@/stores/auth.store';
import { useOrgs, useUpdateOrg } from '@/features/orgs/hooks/useOrgs';
import { useUIStore } from '@/stores/ui.store';
import { useToast } from '@/components/ui/use-toast';

const orgSettingsSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  logoUrl: z.string().url('Must be a valid URL').optional().or(z.literal('')),
});

type OrgSettingsFormValues = z.infer<typeof orgSettingsSchema>;

export default function OrgSettingsPage() {
  const { user } = useAuthStore();
  const { activeOrgId } = useUIStore();
  const { data: orgs } = useOrgs();
  const { toast } = useToast();

  // Find the active org or the user's primary org
  const activeOrg = orgs?.find((o) => o.id === activeOrgId) ?? orgs?.[0];
  const updateMutation = useUpdateOrg(activeOrg?.id ?? '');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<OrgSettingsFormValues>({ resolver: zodResolver(orgSettingsSchema) });

  useEffect(() => {
    if (activeOrg) {
      reset({ name: activeOrg.name, logoUrl: activeOrg.logoUrl ?? '' });
    }
  }, [activeOrg, reset]);

  async function onSubmit(data: OrgSettingsFormValues) {
    try {
      await updateMutation.mutateAsync({ name: data.name, logoUrl: data.logoUrl || null });
      toast({ title: 'Organization settings saved' });
    } catch {
      toast({ title: 'Error', description: 'Failed to save settings.', variant: 'destructive' });
    }
  }

  if (!activeOrg) {
    return (
      <div className="text-center py-16">
        <Building2 className="h-10 w-10 mx-auto text-muted-foreground mb-3 opacity-50" />
        <p className="text-muted-foreground">No organization found.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Organization Settings</h1>
        <p className="text-muted-foreground mt-1">Manage your organization's details</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Building2 className="h-4 w-4" />
            General
          </CardTitle>
          <CardDescription>Update organization name and branding</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="org-name">Organization Name</Label>
              <Input id="org-name" {...register('name')} />
              {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="org-logo">Logo URL</Label>
              <Input id="org-logo" type="url" placeholder="https://..." {...register('logoUrl')} />
              {errors.logoUrl && <p className="text-xs text-destructive">{errors.logoUrl.message}</p>}
              {activeOrg.logoUrl && (
                <img
                  src={activeOrg.logoUrl}
                  alt="Logo preview"
                  className="h-12 w-12 rounded-md object-cover mt-2"
                />
              )}
            </div>

            <div className="flex justify-end">
              <Button type="submit" disabled={!isDirty || updateMutation.isPending}>
                {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
