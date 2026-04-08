import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@our-conversation-book/ui";
import { StoryCanvas, StoryDeck, StoryPanel } from "./story-canvas";

type DialogStoryArgs = {
  triggerLabel: string;
  title: string;
  description: string;
  defaultOpen: boolean;
};

const meta = {
  title: "Primitives/Dialog",
  parameters: {
    layout: "fullscreen",
  },
  tags: ["autodocs"],
  args: {
    triggerLabel: "Open dialog",
    title: "Finalize draft",
    description: "Explicit actions are the only place where live ordering flow may start.",
    defaultOpen: false,
  },
  render: (args) => (
    <StoryCanvas>
      <StoryDeck
        eyebrow="Primitives"
        title="Dialog"
        description="Modal glass surface for explicit confirmation moments."
      >
        <StoryPanel className="flex justify-start">
          <Dialog defaultOpen={args.defaultOpen}>
            <DialogTrigger asChild>
              <Button variant="secondary">{args.triggerLabel}</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{args.title}</DialogTitle>
                <DialogDescription>{args.description}</DialogDescription>
              </DialogHeader>
            </DialogContent>
          </Dialog>
        </StoryPanel>
      </StoryDeck>
    </StoryCanvas>
  ),
} satisfies Meta<DialogStoryArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Open: Story = {
  args: {
    defaultOpen: true,
  },
};
