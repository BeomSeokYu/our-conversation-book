import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Checkbox } from "@our-conversation-book/ui";
import { StoryCanvas, StoryDeck, StoryPanel } from "./story-canvas";

const meta = {
  title: "Primitives/Checkbox",
  component: Checkbox,
  parameters: {
    layout: "fullscreen",
  },
  tags: ["autodocs"],
  args: {
    defaultChecked: true,
  },
  render: (args) => (
    <StoryCanvas>
      <StoryDeck
        eyebrow="Primitives"
        title="Checkbox"
        description="Compact boolean control used in preserve-user-edits and remember-me flows."
      >
        <StoryPanel className="flex flex-col gap-4">
          <label className="flex items-center gap-3 text-sm text-[color:var(--ui-color-foreground)]">
            <Checkbox {...args} />
            Preserve user edits
          </label>
          <label className="flex items-center gap-3 text-sm text-[color:var(--ui-color-muted)]">
            <Checkbox />
            Remember this browser
          </label>
        </StoryPanel>
      </StoryDeck>
    </StoryCanvas>
  ),
} satisfies Meta<typeof Checkbox>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
