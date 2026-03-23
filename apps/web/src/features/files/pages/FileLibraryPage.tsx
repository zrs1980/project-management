import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { Folder, FolderOpen, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useFiles, useUploadFile, useFileDownloadUrl, useDeleteFile } from '../hooks/useFiles';
import { FileUploadZone } from '../components/FileUploadZone';
import { FileList } from '../components/FileList';
import { useToast } from '@/components/ui/use-toast';
import { useAuthStore } from '@/stores/auth.store';
import { INTERNAL_ROLES } from '@repo/types';
import { TooltipProvider } from '@/components/ui/tooltip';

const FOLDERS = ['General', 'Contracts', 'Specifications', 'Reports', 'Training'];

export default function FileLibraryPage() {
  const { orgId, projectId } = useParams<{ orgId: string; projectId: string }>();
  const { user } = useAuthStore();
  const [currentFolder, setCurrentFolder] = useState<string | undefined>(undefined);
  const { data: files, isLoading } = useFiles(orgId ?? '', projectId ?? '', currentFolder);
  const uploadMutation = useUploadFile(orgId ?? '', projectId ?? '');
  const downloadMutation = useFileDownloadUrl(orgId ?? '', projectId ?? '');
  const deleteMutation = useDeleteFile(orgId ?? '', projectId ?? '');
  const { toast } = useToast();

  const isInternal = user ? INTERNAL_ROLES.includes(user.role) : false;

  async function handleUpload(file: File) {
    await uploadMutation.mutateAsync({ file, folder: currentFolder });
  }

  async function handleDownload(fileId: string, fileName: string) {
    try {
      const url = await downloadMutation.mutateAsync(fileId);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      a.target = '_blank';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch {
      toast({ title: 'Error', description: 'Failed to download file.', variant: 'destructive' });
    }
  }

  async function handleDelete(fileId: string) {
    try {
      await deleteMutation.mutateAsync(fileId);
      toast({ title: 'File deleted' });
    } catch {
      toast({ title: 'Error', description: 'Failed to delete file.', variant: 'destructive' });
    }
  }

  return (
    <TooltipProvider>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">File Library</h1>
          <p className="text-muted-foreground mt-1">
            Documents and files for this project
          </p>
        </div>

        {/* Folder navigation */}
        <div className="flex flex-wrap gap-2">
          <Button
            variant={currentFolder === undefined ? 'default' : 'outline'}
            size="sm"
            onClick={() => setCurrentFolder(undefined)}
            className="gap-1.5"
          >
            <FolderOpen className="h-4 w-4" />
            All Files
            {!currentFolder && files && (
              <Badge variant="secondary" className="ml-1 text-xs h-4 px-1">
                {files.length}
              </Badge>
            )}
          </Button>
          {FOLDERS.map((folder) => (
            <Button
              key={folder}
              variant={currentFolder === folder ? 'default' : 'outline'}
              size="sm"
              onClick={() => setCurrentFolder(folder)}
              className="gap-1.5"
            >
              <Folder className="h-4 w-4" />
              {folder}
            </Button>
          ))}
          {currentFolder && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setCurrentFolder(undefined)}
              className="gap-1.5"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
          )}
        </div>

        {/* Upload zone */}
        <FileUploadZone onUpload={handleUpload} folder={currentFolder} />

        {/* File list */}
        <FileList
          files={files ?? []}
          isLoading={isLoading}
          onDownload={handleDownload}
          onDelete={handleDelete}
          canDelete={isInternal}
        />
      </div>
    </TooltipProvider>
  );
}
