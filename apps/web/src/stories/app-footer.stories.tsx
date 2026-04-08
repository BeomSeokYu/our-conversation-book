import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { AppFooter } from "../app/_components/app-footer";
import { StoryCanvas } from "./story-canvas";

const meta = {
  title: "Blocks/AppFooter",
  parameters: {
    layout: "fullscreen",
  },
  tags: ["autodocs"],
  render: () => (
    <StoryCanvas fullWidth>
      <AppFooter />
    </StoryCanvas>
  ),
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
