import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@our-conversation-book/ui";
import { StoryCanvas, StoryDeck } from "./story-canvas";

type CardStoryArgs = {
  title: string;
  description: string;
  accentLabel: string;
  accentValue: string;
  successLabel: string;
  successValue: string;
};

const meta = {
  title: "Primitives/Card",
  parameters: {
    layout: "fullscreen",
  },
  tags: ["autodocs"],
  args: {
    title: "Customer-facing summary",
    description:
      "Cards separate editorial clusters through spacing and layered surfaces instead of heavy lines.",
    accentLabel: "Mode",
    accentValue: "Demo-first workspace",
    successLabel: "Status",
    successValue: "Ready for review",
  },
  render: (args) => (
    <StoryCanvas>
      <StoryDeck
        eyebrow="Primitives"
        title="Card"
        description="The base floating surface for dense account, draft, and order content."
      >
        <Card className="max-w-2xl">
          <CardHeader>
            <CardTitle>{args.title}</CardTitle>
            <CardDescription>{args.description}</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <div className="rounded-[1.25rem] bg-[rgba(0,88,188,0.06)] p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[color:var(--ui-color-primary)]">
                {args.accentLabel}
              </p>
              <p className="mt-2 text-sm font-semibold text-[color:var(--ui-color-foreground)]">
                {args.accentValue}
              </p>
            </div>
            <div className="rounded-[1.25rem] bg-[rgba(0,105,73,0.06)] p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[color:var(--ui-color-success)]">
                {args.successLabel}
              </p>
              <p className="mt-2 text-sm font-semibold text-[color:var(--ui-color-foreground)]">
                {args.successValue}
              </p>
            </div>
          </CardContent>
        </Card>
      </StoryDeck>
    </StoryCanvas>
  ),
} satisfies Meta<CardStoryArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
