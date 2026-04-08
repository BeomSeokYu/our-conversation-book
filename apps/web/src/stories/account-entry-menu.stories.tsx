import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { AccountEntryMenu } from "../app/_components/account-entry-menu";
import { StoryCanvas } from "./story-canvas";

const meta = {
  title: "Blocks/AccountEntryMenu",
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  render: () => (
    <StoryCanvas>
      <div className="flex w-full justify-end p-10">
        <AccountEntryMenu
          nickname="대화책 고객"
          email="member@example.com"
          onLogout={async () => {
            return;
          }}
        />
      </div>
    </StoryCanvas>
  ),
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
