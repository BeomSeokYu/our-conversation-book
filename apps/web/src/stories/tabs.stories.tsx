import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@our-conversation-book/ui";
import { StoryCanvas, StoryDeck, StoryPanel } from "./story-canvas";

const meta = {
  title: "Primitives/Tabs",
  component: Tabs,
  parameters: {
    layout: "fullscreen",
  },
  tags: ["autodocs"],
  args: {
    defaultValue: "books",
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
        title="Tabs"
        description="Compact segmented navigation for books, orders, and review modes."
      >
        <StoryPanel>
          <Tabs {...args}>
            <TabsList>
              <TabsTrigger value="books">Books</TabsTrigger>
              <TabsTrigger value="orders">Orders</TabsTrigger>
              <TabsTrigger value="lookup">Lookup</TabsTrigger>
            </TabsList>
            <TabsContent value="books">Member-owned draft and book history surface.</TabsContent>
            <TabsContent value="orders">Order production states and support context.</TabsContent>
            <TabsContent value="lookup">Public retrieval path for guest customers.</TabsContent>
          </Tabs>
        </StoryPanel>
      </StoryDeck>
    </StoryCanvas>
  ),
} satisfies Meta<typeof Tabs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
