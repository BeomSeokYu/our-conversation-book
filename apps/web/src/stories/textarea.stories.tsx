import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Textarea } from "@our-conversation-book/ui";
import { StoryCanvas, StoryDeck, StoryPanel } from "./story-canvas";

const meta = {
  title: "Primitives/Textarea",
  component: Textarea,
  parameters: {
    layout: "fullscreen",
  },
  tags: ["autodocs"],
  args: {
    defaultValue:
      "중요한 대화는 그대로 남기고, 긴 흐름은 산문으로 정리하는 회고록 편집 surface입니다.",
  },
  render: (args) => (
    <StoryCanvas>
      <StoryDeck
        eyebrow="Primitives"
        title="Textarea"
        description="Long-form editing surface for page copy, summaries, and review notes."
      >
        <StoryPanel className="grid gap-3">
          <label className="text-sm font-semibold text-[color:var(--ui-color-foreground)]">
            Draft Body
          </label>
          <Textarea {...args} />
        </StoryPanel>
      </StoryDeck>
    </StoryCanvas>
  ),
} satisfies Meta<typeof Textarea>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
