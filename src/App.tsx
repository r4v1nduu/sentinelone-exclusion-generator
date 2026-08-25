import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { ThemeToggle } from '@/components/theme-toggle';
import { cn } from '@/lib/utils';
import {
  ShieldAlert,
  Monitor,
  Apple,
  Terminal,
  Server,
  Settings2,
  FolderKey,
  FileJson,
  Info,
  Copy,
  Check,
  ChevronRight,
  File,
  Folder,
  LockKeyhole,
} from 'lucide-react';

const OS_OPTIONS = [
  { value: 'Windows', label: 'Windows', icon: Monitor },
  { value: 'macOS', label: 'macOS', icon: Apple },
  { value: 'Linux', label: 'Linux', icon: Terminal },
] as const;

const INTERACTION_LEVELS = [
  {
    value: 'Interoperability Focus (disable_in_process_monitor)',
    apiValue: 'disable_in_process_monitor',
    title: 'Interoperability Focus',
    description: 'Disables in-process monitoring only. Lower risk, keeps most protections active.',
  },
  {
    value: 'Performance Focus (disable_all_monitors)',
    apiValue: 'disable_all_monitors',
    title: 'Performance Focus',
    description: 'Disables all monitors for the target. Maximum performance, minimum visibility.',
  },
] as const;

function computeScope(accountName: string, siteName: string, groupName: string) {
  let scope = accountName ? 'account' : 'tenant';
  let scopePath = 'Global';

  if (accountName) {
    scopePath += `\\${accountName}`;
  }
  if (accountName && siteName) {
    scopePath += `\\${siteName}`;
    scope = 'site';
  }
  if (accountName && siteName && groupName) {
    scopePath += `\\${groupName}`;
    scope = 'group';
  }

  return { scope, scopePath };
}

function App() {
  const [inputText, setInputText] = useState('');
  const [category, setCategory] = useState('Agent Interoperability');
  const [osType, setOsType] = useState<(typeof OS_OPTIONS)[number]['value']>('Windows');
  const [accountName, setAccountName] = useState('');
  const [siteName, setSiteName] = useState('');
  const [groupName, setGroupName] = useState('');
  const [namePrefix, setNamePrefix] = useState('Bulk Exclusion');
  const [interactionLevel, setInteractionLevel] = useState<(typeof INTERACTION_LEVELS)[number]['value']>(
    INTERACTION_LEVELS[0].value
  );
  const [childProcess, setChildProcess] = useState(false);
  const [includeSubfolders, setIncludeSubfolders] = useState(false);
  const [copied, setCopied] = useState(false);

  const paths = useMemo(() => {
    return inputText
      .split('\n')
      .map((p) => p.trim())
      .filter((p) => p !== '' && !p.startsWith('#'));
  }, [inputText]);

  const folderCount = useMemo(() => paths.filter((p) => p.endsWith('\\') || p.endsWith('/')).length, [paths]);

  const scope = useMemo(() => computeScope(accountName, siteName, groupName), [accountName, siteName, groupName]);

  const output = useMemo(() => {
    // Map human-readable UI values back to SentinelOne API values
    const outputOsType = {
      Windows: 'windows',
      macOS: 'macos',
      Linux: 'linux',
    }[osType];

    const outputCategory = {
      'Agent Interoperability': 'agent_interoperability',
      'Alerts (Suppress)': 'alerts',
    }[category] || 'agent_interoperability';

    const outputInteraction =
      INTERACTION_LEVELS.find((l) => l.value === interactionLevel)?.apiValue || 'disable_in_process_monitor';

    const exclusions = paths.map((p) => {
      const isFolder = p.endsWith('\\') || p.endsWith('/');

      let finalPath = p;
      if (isFolder) {
        // Remove existing trailing slashes and append the correct OS-specific one
        finalPath = finalPath.replace(/[\\/]+$/, '');
        finalPath += outputOsType === 'windows' ? '\\' : '/';
      }

      return {
        name: `${namePrefix} - ${finalPath}`,
        category: outputCategory,
        type: 'path',
        os: outputOsType,
        condition: finalPath,
        scope: scope.scope,
        scopePath: scope.scopePath,
        pathType: isFolder ? 'folder' : 'file',
        folder: isFolder ? 'True' : 'False',
        subfolders: isFolder ? (includeSubfolders ? 'True' : 'False') : 'N/A',
        source: 'user',
        warning: 'NONE',
        inAppInventory: 'False',
        interactionLevel: outputInteraction,
        childProcess: childProcess ? 'True' : 'False',
        tags: [],
        tagIds: [],
      };
    });

    return { version: '1', exclusions };
  }, [paths, osType, category, interactionLevel, namePrefix, scope, includeSubfolders, childProcess]);

  const jsonString = useMemo(() => JSON.stringify(output, null, 2), [output]);

  const handleDownload = () => {
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'exclusions.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(jsonString);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="min-h-screen bg-muted/20 text-foreground font-sans flex flex-col selection:bg-primary/20 selection:text-primary">
      {/* Top Navbar */}
      <header className="sticky top-0 z-20 border-b bg-background/95 backdrop-blur">
        <div className="flex h-16 items-center justify-between gap-2.5 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
          <div className="flex items-center gap-2.5 font-bold text-xl tracking-tight">
            <div className="bg-primary/10 p-1.5 rounded-md">
              <ShieldAlert className="h-5 w-5 text-primary" />
            </div>
            <span>SentinelOne <span className="text-muted-foreground font-medium">Exclusions</span></span>
          </div>
          <div className="flex items-center gap-3">
            <Badge variant="secondary" className="hidden sm:inline-flex gap-1.5 h-6 px-2.5">
              <LockKeyhole className="h-3 w-3" />
              Runs entirely in your browser
            </Badge>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8 sm:py-10">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Bulk Exclusion Generator</h1>
          <p className="mt-2 text-muted-foreground text-lg">
            Format file and folder paths into a SentinelOne-compatible JSON payload for bulk import.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

          {/* Left Column - Settings */}
          <div className="lg:col-span-5 space-y-6">

            {/* Target Scope Card */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Server className="h-5 w-5 text-muted-foreground" />
                  Deployment Targets
                </CardTitle>
                <CardDescription>Define the scope and OS for your exclusions.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2.5">
                  <Label className="font-medium">OS Type</Label>
                  <RadioGroup
                    value={osType}
                    onValueChange={(value) => value && setOsType(value as typeof osType)}
                    className="grid grid-cols-3 gap-2"
                  >
                    {OS_OPTIONS.map((opt) => (
                      <label
                        key={opt.value}
                        className={cn(
                          'relative flex cursor-pointer flex-col items-center gap-1.5 rounded-lg border p-3 text-sm font-medium transition-colors',
                          osType === opt.value
                            ? 'border-primary bg-primary/5 text-foreground'
                            : 'border-border text-muted-foreground hover:bg-muted/50'
                        )}
                      >
                        <opt.icon className="h-5 w-5" />
                        {opt.label}
                        <RadioGroupItem value={opt.value} className="absolute inset-0 size-full opacity-0" />
                      </label>
                    ))}
                  </RadioGroup>
                </div>

                <div className="rounded-lg border bg-muted/40 p-4 space-y-4">
                  <div className="space-y-1.5">
                    <Label className="font-semibold text-sm">Target Scope</Label>
                    <div className="flex flex-wrap items-center gap-1 text-xs">
                      {scope.scopePath.split('\\').map((segment, i, arr) => (
                        <span key={i} className="flex items-center gap-1">
                          <Badge variant={i === arr.length - 1 ? 'default' : 'outline'} className="font-normal">
                            {segment}
                          </Badge>
                          {i < arr.length - 1 && <ChevronRight className="h-3 w-3 text-muted-foreground" />}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-4 pt-1">
                    <div className="space-y-2">
                      <Label className="text-xs font-medium text-muted-foreground">
                        Account Name <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        value={accountName}
                        onChange={(e) => setAccountName(e.target.value)}
                        placeholder="e.g. Acme Corp"
                        className="bg-background w-full"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label className="text-xs font-medium text-muted-foreground">Site Name</Label>
                      <Input
                        value={siteName}
                        onChange={(e) => {
                          setSiteName(e.target.value);
                          if (!e.target.value) setGroupName('');
                        }}
                        placeholder="Leave blank for Account scope"
                        className="bg-background w-full"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label className="text-xs font-medium text-muted-foreground">Group Name</Label>
                      <Input
                        value={groupName}
                        onChange={(e) => setGroupName(e.target.value)}
                        placeholder="Leave blank for Site scope"
                        disabled={!siteName}
                        className="bg-background disabled:opacity-50 w-full"
                      />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Exclusion Settings Card */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Settings2 className="h-5 w-5 text-muted-foreground" />
                  Exclusion Settings
                </CardTitle>
                <CardDescription>Configure how the exclusion behaves.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <Tabs value={category} onValueChange={(value) => value && setCategory(value as string)}>
                  <TabsList className="w-full">
                    <TabsTrigger value="Agent Interoperability">Agent Interoperability</TabsTrigger>
                    <TabsTrigger value="Alerts (Suppress)">Alerts (Suppress)</TabsTrigger>
                  </TabsList>

                  <TabsContent value="Agent Interoperability" className="pt-4">
                    <div className="space-y-2.5">
                      <Label>Agent Interaction Level</Label>
                      <RadioGroup
                        value={interactionLevel}
                        onValueChange={(value) => value && setInteractionLevel(value as typeof interactionLevel)}
                        className="gap-2"
                      >
                        {INTERACTION_LEVELS.map((level) => (
                          <label
                            key={level.value}
                            className={cn(
                              'flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors',
                              interactionLevel === level.value
                                ? 'border-primary bg-primary/5'
                                : 'border-border hover:bg-muted/40'
                            )}
                          >
                            <RadioGroupItem value={level.value} className="mt-0.5" />
                            <div className="space-y-1">
                              <p className="text-sm font-medium leading-none">{level.title}</p>
                              <p className="text-xs text-muted-foreground">{level.description}</p>
                              <code className="text-[11px] text-muted-foreground/70">{level.apiValue}</code>
                            </div>
                          </label>
                        ))}
                      </RadioGroup>
                    </div>
                  </TabsContent>

                  <TabsContent value="Alerts (Suppress)" className="pt-4">
                    <Alert>
                      <Info />
                      <AlertTitle>Alert suppression</AlertTitle>
                      <AlertDescription>
                        These paths will be excluded from triggering alerts, without changing agent monitoring behavior.
                      </AlertDescription>
                    </Alert>
                  </TabsContent>
                </Tabs>

                <Separator />

                <div className="space-y-2.5">
                  <Label>Name Prefix</Label>
                  <Input
                    value={namePrefix}
                    onChange={(e) => setNamePrefix(e.target.value)}
                    className="bg-background w-full"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3">
                  <div className="flex items-center justify-between gap-3 rounded-md border p-3 bg-background hover:border-primary/30 transition-colors">
                    <div className="space-y-0.5">
                      <Label htmlFor="childProcess" className="font-medium">
                        Include Child Processes
                      </Label>
                      <p className="text-xs text-muted-foreground">
                        Apply to child processes spawned by the target.
                      </p>
                    </div>
                    <Switch id="childProcess" checked={childProcess} onCheckedChange={setChildProcess} />
                  </div>

                  <div className="flex items-center justify-between gap-3 rounded-md border p-3 bg-background hover:border-primary/30 transition-colors">
                    <div className="space-y-0.5">
                      <Label htmlFor="subfolders" className="font-medium">
                        Include Subfolders
                      </Label>
                      <p className="text-xs text-muted-foreground">
                        Apply recursively to all subdirectories (folders only).
                      </p>
                    </div>
                    <Switch id="subfolders" checked={includeSubfolders} onCheckedChange={setIncludeSubfolders} />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Paths Input */}
          <div className="lg:col-span-7 flex flex-col h-full min-h-[600px]">
            <Card className="flex-1 flex flex-col">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <FolderKey className="h-5 w-5 text-primary" />
                  Paths to Exclude
                </CardTitle>
                <CardDescription>Paste one path per line, then review the generated payload.</CardDescription>
              </CardHeader>

              <CardContent className="flex-1 flex flex-col gap-4">
                <Alert>
                  <Info />
                  <AlertTitle>Formatting rules</AlertTitle>
                  <AlertDescription>
                    Folders must end with <code className="px-1 py-0.5 bg-muted rounded font-semibold text-foreground">/</code> or{' '}
                    <code className="px-1 py-0.5 bg-muted rounded font-semibold text-foreground">\</code>. Files should not.
                    Lines starting with <code className="px-1 py-0.5 bg-muted rounded font-semibold text-foreground">#</code> are ignored.
                  </AlertDescription>
                </Alert>

                <Tabs defaultValue="editor" className="flex-1 flex flex-col min-h-[360px]">
                  <TabsList>
                    <TabsTrigger value="editor">Editor</TabsTrigger>
                    <TabsTrigger value="preview">JSON Preview</TabsTrigger>
                  </TabsList>

                  <TabsContent value="editor" className="flex-1 flex flex-col mt-3">
                    <Textarea
                      placeholder={`C:\\Program Files\\SomeVendor\\\nC:\\ProgramData\\SomeVendor\\config.xml`}
                      value={inputText}
                      onChange={(e) => setInputText(e.target.value)}
                      className="flex-1 min-h-[340px] font-mono text-sm resize-none"
                    />
                  </TabsContent>

                  <TabsContent value="preview" className="flex-1 flex flex-col mt-3">
                    <ScrollArea className="flex-1 min-h-[340px] rounded-lg border bg-muted/30">
                      <pre className="p-4 text-xs font-mono leading-relaxed">{jsonString}</pre>
                    </ScrollArea>
                  </TabsContent>
                </Tabs>
              </CardContent>

              <CardFooter className="flex flex-col sm:flex-row justify-between items-center gap-4">
                <div className="flex items-center gap-2 text-sm font-medium w-full sm:w-auto flex-wrap">
                  {paths.length > 0 ? (
                    <>
                      <Badge variant="secondary" className="gap-1.5">
                        <Info className="h-3 w-3" />
                        {paths.length} {paths.length === 1 ? 'path' : 'paths'}
                      </Badge>
                      <Badge variant="outline" className="gap-1">
                        <Folder className="h-3 w-3" /> {folderCount}
                      </Badge>
                      <Badge variant="outline" className="gap-1">
                        <File className="h-3 w-3" /> {paths.length - folderCount}
                      </Badge>
                    </>
                  ) : (
                    <span className="text-muted-foreground px-1">No paths entered</span>
                  )}
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <Button
                    onClick={handleCopy}
                    disabled={paths.length === 0}
                    variant="outline"
                    className="flex-1 sm:flex-none gap-2"
                  >
                    {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    {copied ? 'Copied' : 'Copy JSON'}
                  </Button>
                  <Button onClick={handleDownload} disabled={paths.length === 0} className="flex-1 sm:flex-none gap-2">
                    <FileJson className="h-4 w-4" />
                    Generate JSON
                  </Button>
                </div>
              </CardFooter>
            </Card>
          </div>

        </div>
      </main>
    </div>
  );
}

export default App;
