import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@our-conversation-book/ui";
import { StoryCanvas, StoryDeck, StoryPanel } from "./story-canvas";

type TableStoryArgs = {
  firstStatus: string;
  secondStatus: string;
};

const meta = {
  title: "Primitives/Table",
  parameters: {
    layout: "fullscreen",
  },
  tags: ["autodocs"],
  args: {
    firstStatus: "processing",
    secondStatus: "confirmed",
  },
  render: (args) => (
    <StoryCanvas>
      <StoryDeck
        eyebrow="Primitives"
        title="Table"
        description="High-density retrieval surface that uses ghost borders rather than hard dividers."
      >
        <StoryPanel>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Channel</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell>GUEST-LEGACY-001</TableCell>
                <TableCell>{args.firstStatus}</TableCell>
                <TableCell>guest lookup</TableCell>
              </TableRow>
              <TableRow>
                <TableCell>MEM-ORDER-001</TableCell>
                <TableCell>{args.secondStatus}</TableCell>
                <TableCell>member history</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </StoryPanel>
      </StoryDeck>
    </StoryCanvas>
  ),
} satisfies Meta<TableStoryArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
