import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Badge } from "@our-conversation-book/ui";
import { StoryCanvas, StoryDeck, StoryPanel } from "./story-canvas";

const meta = {
  title: "Primitives/Badge",
  component: Badge,
  parameters: {
    layout: "fullscreen",
  },
  tags: ["autodocs"],
  args: {
    children: "Primary badge",
    variant: "default",
  },
  argTypes: {
    variant: {
      control: "inline-radio",
      options: ["default", "secondary", "success", "outline"],
    },
  },
  render: (args) => (
    <StoryCanvas>
      <StoryDeck
        eyebrow="Primitives"
        title="Badge"
        description="Status tokens for customer-facing states and compact editorial labels."
      >
        <StoryPanel className="flex flex-wrap gap-3">
          <Badge {...args} />
          <Badge variant="secondary">Raised label</Badge>
          <Badge variant="success">Ready</Badge>
          <Badge variant="outline">Ghost border</Badge>
        </StoryPanel>
      </StoryDeck>
    </StoryCanvas>
  ),
} satisfies Meta<typeof Badge>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
