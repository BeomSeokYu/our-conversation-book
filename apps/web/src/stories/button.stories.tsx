import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Button } from "@our-conversation-book/ui";
import { StoryCanvas, StoryDeck, StoryPanel } from "./story-canvas";

const meta = {
  title: "Primitives/Button",
  component: Button,
  parameters: {
    layout: "fullscreen",
  },
  tags: ["autodocs"],
  args: {
    children: "Primary action",
    variant: "default",
    size: "default",
  },
  argTypes: {
    variant: {
      control: "inline-radio",
      options: ["default", "secondary", "outline", "ghost", "link"],
    },
    size: {
      control: "inline-radio",
      options: ["default", "sm", "lg", "icon"],
    },
  },
  render: (args) => (
    <StoryCanvas>
      <StoryDeck
        eyebrow="Primitives"
        title="Button"
        description="Primary, glass, outline, and size variants for the editorial action surface."
      >
        <div className="grid gap-4 lg:grid-cols-2">
          <StoryPanel className="flex flex-wrap gap-3">
            <Button {...args} />
          </StoryPanel>
          <StoryPanel className="flex flex-wrap items-center gap-3">
            <Button size="sm">Small</Button>
            <Button>Default</Button>
            <Button size="lg">Large</Button>
            <Button size="icon" aria-label="Open detail">
              +
            </Button>
          </StoryPanel>
        </div>
      </StoryDeck>
    </StoryCanvas>
  ),
} satisfies Meta<typeof Button>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Secondary: Story = {
  args: {
    children: "Glass action",
    variant: "secondary",
  },
};

export const Outline: Story = {
  args: {
    children: "Outline",
    variant: "outline",
  },
};
