import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Input } from "@our-conversation-book/ui";
import { StoryCanvas, StoryDeck, StoryPanel } from "./story-canvas";

const meta = {
  title: "Primitives/Input",
  component: Input,
  parameters: {
    layout: "fullscreen",
  },
  tags: ["autodocs"],
  args: {
    type: "email",
    placeholder: "curator@example.com",
  },
  argTypes: {
    type: {
      control: "inline-radio",
      options: ["text", "email", "password"],
    },
  },
  render: (args) => (
    <StoryCanvas>
      <StoryDeck
        eyebrow="Primitives"
        title="Input"
        description="Recessed input fields for account access and order lookup forms."
      >
        <div className="grid gap-4 lg:grid-cols-2">
          <StoryPanel className="grid gap-3">
            <label className="text-sm font-semibold text-[color:var(--ui-color-foreground)]">
              Email
            </label>
            <Input {...args} />
          </StoryPanel>
          <StoryPanel className="grid gap-3">
            <label className="text-sm font-semibold text-[color:var(--ui-color-foreground)]">
              Order Number
            </label>
            <Input placeholder="GUEST-LEGACY-001" />
          </StoryPanel>
        </div>
      </StoryDeck>
    </StoryCanvas>
  ),
} satisfies Meta<typeof Input>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
