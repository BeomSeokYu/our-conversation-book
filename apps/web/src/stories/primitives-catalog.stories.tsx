import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Checkbox,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Input,
  ProgressSteps,
  Separator,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
} from "@our-conversation-book/ui";
import { StoryCanvas, StoryDeck, StoryPanel } from "./story-canvas";

const meta = {
  title: "Primitives/Catalog",
  parameters: {
    layout: "fullscreen",
  },
  tags: ["autodocs"],
  render: () => (
    <StoryCanvas>
      <StoryDeck
        eyebrow="Primitives"
        title="APP-001 primitive catalog"
        description="Overview surface for the shared primitive set. Use the dedicated primitive stories for prop-level review and controls."
      >
        <StoryPanel className="flex flex-wrap gap-3">
          <Button>Primary action</Button>
          <Button variant="secondary">Glass action</Button>
          <Button variant="outline">Outline</Button>
          <Badge>Primary badge</Badge>
          <Badge variant="success">Ready</Badge>
          <Badge variant="secondary">Raised</Badge>
        </StoryPanel>

        <Card>
          <CardHeader>
            <CardTitle>Inputs</CardTitle>
            <CardDescription>Text controls, textarea, and checkbox states.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <Input placeholder="Email" />
            <Input type="password" placeholder="Password" />
            <Textarea className="md:col-span-2" defaultValue="대화책 초안 문장을 바로 조정하는 editing surface." />
            <label className="flex items-center gap-3 text-sm text-[color:var(--ui-color-muted)]">
              <Checkbox defaultChecked />
              preserve user edits
            </label>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Tabs and steps</CardTitle>
            <CardDescription>Navigation and process primitives.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
            <Tabs defaultValue="books">
              <TabsList>
                <TabsTrigger value="books">Books</TabsTrigger>
                <TabsTrigger value="orders">Orders</TabsTrigger>
              </TabsList>
              <TabsContent value="books">Member-owned drafts and books history.</TabsContent>
              <TabsContent value="orders">Customer-facing order timeline and retrieval.</TabsContent>
            </Tabs>
            <ProgressSteps
              currentStep={2}
              steps={[
                { title: "Upload" },
                { title: "Draft review" },
                { title: "Order confirmation" },
              ]}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Table and overlays</CardTitle>
            <CardDescription>Dense data and overlay primitives.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-6">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell>GUEST-LEGACY-001</TableCell>
                  <TableCell>processing</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell>MEM-ORDER-001</TableCell>
                  <TableCell>confirmed</TableCell>
                </TableRow>
              </TableBody>
            </Table>
            <Separator />
            <div className="flex flex-wrap gap-3">
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="secondary">Open dialog</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Dialog primitive</DialogTitle>
                    <DialogDescription>Shared confirmation surface.</DialogDescription>
                  </DialogHeader>
                </DialogContent>
              </Dialog>
              <Sheet>
                <SheetTrigger asChild>
                  <Button>Open sheet</Button>
                </SheetTrigger>
                <SheetContent>
                  <SheetHeader>
                    <SheetTitle>Sheet primitive</SheetTitle>
                    <SheetDescription>Side inspector for page-level edits.</SheetDescription>
                  </SheetHeader>
                </SheetContent>
              </Sheet>
            </div>
          </CardContent>
        </Card>
      </StoryDeck>
    </StoryCanvas>
  ),
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
