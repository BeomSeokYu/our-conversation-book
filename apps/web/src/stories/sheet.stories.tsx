import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import {
  Button,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@our-conversation-book/ui";
import { StoryCanvas, StoryDeck, StoryPanel } from "./story-canvas";

type SheetStoryArgs = {
  triggerLabel: string;
  title: string;
  description: string;
  side: "right" | "left" | "top" | "bottom";
  defaultOpen: boolean;
};

const meta = {
  title: "Primitives/Sheet",
  parameters: {
    layout: "fullscreen",
  },
  tags: ["autodocs"],
  args: {
    triggerLabel: "Open sheet",
    title: "Page inspector",
    description: "Review locked fields, provenance, and customer-facing metadata in a side surface.",
    side: "right",
    defaultOpen: false,
  },
  argTypes: {
    side: {
      control: "inline-radio",
      options: ["right", "left", "top", "bottom"],
    },
  },
  render: (args) => (
    <StoryCanvas>
      <StoryDeck
        eyebrow="Primitives"
        title="Sheet"
        description="Side-panel inspector for page-level edits and account context."
      >
        <StoryPanel className="flex justify-start">
          <Sheet defaultOpen={args.defaultOpen}>
            <SheetTrigger asChild>
              <Button>{args.triggerLabel}</Button>
            </SheetTrigger>
            <SheetContent side={args.side}>
              <SheetHeader>
                <SheetTitle>{args.title}</SheetTitle>
                <SheetDescription>{args.description}</SheetDescription>
              </SheetHeader>
            </SheetContent>
          </Sheet>
        </StoryPanel>
      </StoryDeck>
    </StoryCanvas>
  ),
} satisfies Meta<SheetStoryArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Open: Story = {
  args: {
    defaultOpen: true,
  },
};
