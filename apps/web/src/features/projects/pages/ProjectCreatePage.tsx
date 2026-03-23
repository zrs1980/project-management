import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useCreateProject } from '../hooks/useProjects';
import { ROUTES } from '@/lib/constants';
import { useToast } from '@/components/ui/use-toast';

const step1Schema = z.object({
  name: z.string().min(2, 'Project name must be at least 2 characters'),
  description: z.string().optional(),
  startDate: z.string().optional(),
  targetGoLiveDate: z.string().optional(),
});

const step2Schema = z.object({
  useTemplate: z.boolean(),
});

type Step1Values = z.infer<typeof step1Schema>;
type Step2Values = z.infer<typeof step2Schema>;

const steps = [
  { id: 1, title: 'Basic Info', description: 'Name and dates' },
  { id: 2, title: 'Template', description: 'Choose a starting point' },
  { id: 3, title: 'Review', description: 'Confirm and create' },
];

export default function ProjectCreatePage() {
  const { orgId } = useParams<{ orgId: string }>();
  const navigate = useNavigate();
  const createMutation = useCreateProject(orgId ?? '');
  const { toast } = useToast();
  const [currentStep, setCurrentStep] = useState(1);
  const [step1Data, setStep1Data] = useState<Step1Values | null>(null);
  const [useTemplate, setUseTemplate] = useState(true);

  const {
    register: register1,
    handleSubmit: handleSubmit1,
    formState: { errors: errors1 },
  } = useForm<Step1Values>({ resolver: zodResolver(step1Schema) });

  function onStep1(data: Step1Values) {
    setStep1Data(data);
    setCurrentStep(2);
  }

  function onStep2() {
    setCurrentStep(3);
  }

  async function handleCreate() {
    if (!step1Data) return;
    try {
      const project = await createMutation.mutateAsync({
        name: step1Data.name,
        description: step1Data.description,
        startDate: step1Data.startDate || undefined,
        targetGoLiveDate: step1Data.targetGoLiveDate || undefined,
        useTemplate,
      });
      toast({
        title: 'Project created',
        description: `${project.name} has been created successfully.`,
      });
      navigate(ROUTES.ORG_PROJECT_DETAIL(orgId ?? '', project.id));
    } catch {
      toast({
        title: 'Error',
        description: 'Failed to create project. Please try again.',
        variant: 'destructive',
      });
    }
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Create Project</h1>
          <p className="text-muted-foreground mt-1">
            Set up a new NetSuite implementation project
          </p>
        </div>
      </div>

      {/* Step indicators */}
      <div className="flex items-center gap-2">
        {steps.map((step, idx) => (
          <div key={step.id} className="flex items-center gap-2">
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-medium transition-colors ${
                currentStep === step.id
                  ? 'bg-primary text-primary-foreground'
                  : currentStep > step.id
                  ? 'bg-green-500 text-white'
                  : 'bg-muted text-muted-foreground'
              }`}
            >
              {currentStep > step.id ? <Check className="h-4 w-4" /> : step.id}
            </div>
            <div className="hidden sm:block">
              <p className="text-xs font-medium">{step.title}</p>
              <p className="text-xs text-muted-foreground">{step.description}</p>
            </div>
            {idx < steps.length - 1 && (
              <div className={`h-0.5 w-8 ${currentStep > step.id ? 'bg-green-500' : 'bg-muted'}`} />
            )}
          </div>
        ))}
      </div>

      {/* Step 1: Basic Info */}
      {currentStep === 1 && (
        <Card>
          <CardHeader>
            <CardTitle>Basic Information</CardTitle>
            <CardDescription>Enter the project name and key dates</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit1(onStep1)} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Project Name *</Label>
                <Input id="name" placeholder="NetSuite Implementation Phase 1" {...register1('name')} />
                {errors1.name && (
                  <p className="text-xs text-destructive">{errors1.name.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  placeholder="Describe the project scope and objectives..."
                  rows={3}
                  {...register1('description')}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="startDate">Start Date</Label>
                  <Input id="startDate" type="date" {...register1('startDate')} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="targetGoLiveDate">Target Go-Live Date</Label>
                  <Input id="targetGoLiveDate" type="date" {...register1('targetGoLiveDate')} />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <Button type="submit">
                  Next
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Step 2: Template */}
      {currentStep === 2 && (
        <Card>
          <CardHeader>
            <CardTitle>Project Template</CardTitle>
            <CardDescription>
              Start from a template or create a blank project
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setUseTemplate(true)}
                className={`p-4 rounded-lg border-2 text-left transition-colors ${
                  useTemplate
                    ? 'border-primary bg-primary/5'
                    : 'border-border hover:border-primary/50'
                }`}
              >
                <div className="font-medium text-sm">NetSuite Implementation</div>
                <div className="text-xs text-muted-foreground mt-1">
                  Pre-built phases: Discovery, Design, Build, Test, Go-Live with standard
                  milestones and tasks.
                </div>
                {useTemplate && (
                  <div className="mt-2">
                    <Check className="h-4 w-4 text-primary" />
                  </div>
                )}
              </button>

              <button
                type="button"
                onClick={() => setUseTemplate(false)}
                className={`p-4 rounded-lg border-2 text-left transition-colors ${
                  !useTemplate
                    ? 'border-primary bg-primary/5'
                    : 'border-border hover:border-primary/50'
                }`}
              >
                <div className="font-medium text-sm">Blank Project</div>
                <div className="text-xs text-muted-foreground mt-1">
                  Start with an empty project and add phases, milestones, and tasks manually.
                </div>
                {!useTemplate && (
                  <div className="mt-2">
                    <Check className="h-4 w-4 text-primary" />
                  </div>
                )}
              </button>
            </div>

            <div className="flex justify-between pt-2">
              <Button variant="outline" onClick={() => setCurrentStep(1)}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back
              </Button>
              <Button onClick={onStep2}>
                Next
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 3: Review */}
      {currentStep === 3 && step1Data && (
        <Card>
          <CardHeader>
            <CardTitle>Review & Create</CardTitle>
            <CardDescription>Confirm the project details before creating</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Project Name</span>
                <span className="font-medium">{step1Data.name}</span>
              </div>
              {step1Data.description && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Description</span>
                  <span className="font-medium text-right max-w-[60%]">{step1Data.description}</span>
                </div>
              )}
              {step1Data.startDate && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Start Date</span>
                  <span className="font-medium">{step1Data.startDate}</span>
                </div>
              )}
              {step1Data.targetGoLiveDate && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Target Go-Live</span>
                  <span className="font-medium">{step1Data.targetGoLiveDate}</span>
                </div>
              )}
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Template</span>
                <span className="font-medium">
                  {useTemplate ? 'NetSuite Implementation' : 'Blank Project'}
                </span>
              </div>
            </div>

            <div className="flex justify-between pt-2">
              <Button variant="outline" onClick={() => setCurrentStep(2)}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back
              </Button>
              <Button onClick={handleCreate} disabled={createMutation.isPending}>
                {createMutation.isPending ? 'Creating...' : 'Create Project'}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
