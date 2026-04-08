import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Separator } from "@our-conversation-book/ui";
import { StoryCanvas, StoryDeck, StoryPanel } from "./story-canvas";

const meta = {
  title: "Primitives/Separator",
  component: Separator,
  parameters: {
    layout: "fullscreen",
  },
  tags: ["autodocs"],
  args: {
    orientation: "horizontal",
  },
  argTypes: {
    orientation: {
      control: "inline-radio",
      options: ["horizontal", "vertical"],
    },
  },
  render: (args) => (
    <StoryCanvas>
      <StoryDeck
        eyebrow="Primitives"
        title="Separator"
        description="Ghost-border fallback for denser content where tonal layering alone is not enough."
      >
        <StoryPanel
          className={
            args.orientation === "vertical"
              ? "flex h-24 flex-row items-center gap-4"
              : "flex flex-col gap-4"
          }
        >
          <div className="text-sm text-[color:var(--ui-color-foreground)]">Section before separator</div>
          <Separator {...args} />
          <div className="text-sm text-[color:var(--ui-color-muted)]">Section after separator</div>
        </StoryPanel>
      </StoryDeck>
    </StoryCanvas>
  ),
} satisfies Meta<typeof Separator>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
