import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ProgressSteps } from "@our-conversation-book/ui";
import { StoryCanvas, StoryDeck, StoryPanel } from "./story-canvas";

const meta = {
  title: "Primitives/ProgressSteps",
  component: ProgressSteps,
  parameters: {
    layout: "fullscreen",
  },
  tags: ["autodocs"],
  args: {
    currentStep: 2,
    steps: [
      { title: "Upload", description: "KakaoTalk txt and optional photo bundle." },
      { title: "Draft review", description: "Shared edit surface and provenance." },
      { title: "Order confirmation", description: "Explicit ordering action only." },
    ],
  },
  render: (args) => (
    <StoryCanvas>
      <StoryDeck
        eyebrow="Primitives"
        title="ProgressSteps"
        description="Editorial stepper for upload, review, and ordering flow checkpoints."
      >
        <StoryPanel>
          <ProgressSteps {...args} />
        </StoryPanel>
      </StoryDeck>
    </StoryCanvas>
  ),
} satisfies Meta<typeof ProgressSteps>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
