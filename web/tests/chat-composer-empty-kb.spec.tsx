import { useRef, useState } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { Database, MessageSquare } from "lucide-react";

import ChatComposer from "@/components/chat/home/ChatComposer";
import type { ContextBudget } from "@/components/chat/home/ContextBudgetChip";
import type { CapabilityDef } from "@/features/capabilities/presentation";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

vi.mock("@/lib/workspace-drafts", () => ({
  currentWorkspaceDraftLocation: () => ({ workspaceId: "", pathname: "/chat" }),
  readWorkspaceDraft: vi.fn().mockResolvedValue(null),
  saveWorkspaceDraft: vi.fn().mockResolvedValue(undefined),
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const activeCap: CapabilityDef = {
  value: "",
  label: "Chat",
  description: "Flexible conversation with any tool",
  icon: MessageSquare,
  allowedTools: [],
};

function Harness({
  knowledgeBases = [],
  selectedKnowledgeBases = [],
  onAddFiles = () => {},
  contextBudget,
  onDraftTaskIdsChange,
}: {
  knowledgeBases?: { name: string }[];
  selectedKnowledgeBases?: string[];
  onAddFiles?: (files: File[]) => void;
  contextBudget?: ContextBudget;
  onDraftTaskIdsChange?: (ids: string[]) => void;
}) {
  const [spaceOpen, setSpaceOpen] = useState(false);
  const composerRef = useRef<HTMLDivElement>(null);
  const capMenuRef = useRef<HTMLDivElement>(null);
  const capBtnRef = useRef<HTMLButtonElement>(null);
  const spaceMenuRef = useRef<HTMLDivElement>(null);
  const spaceBtnRef = useRef<HTMLButtonElement>(null);
  const dragCounter = useRef(0);

  return (
    <ChatComposer
      composerRef={composerRef}
      capMenuRef={capMenuRef}
      capBtnRef={capBtnRef}
      spaceMenuRef={spaceMenuRef}
      spaceBtnRef={spaceBtnRef}
      dragCounter={dragCounter}
      dragging={false}
      capMenuOpen={false}
      spaceMenuOpen={spaceOpen}
      hasMessages={false}
      attachments={[]}
      attachmentError={null}
      activeCap={activeCap}
      knowledgeBases={knowledgeBases}
      contextBudget={contextBudget}
      onDraftTaskIdsChange={onDraftTaskIdsChange}
      llmOptions={[]}
      activeLLMDefault={null}
      llmSelection={null}
      llmOptionsLoading={false}
      llmOptionsError={false}
      selectedNotebookRecords={[]}
      selectedBookReferences={[]}
      selectedHistorySessions={[]}
      selectedAgentSessions={[]}
      selectedQuestionEntries={[]}
      notebookReferenceGroups={[]}
      selectedPersona={null}
      selectedMemoryFiles={[]}
      selectedKnowledgeBases={selectedKnowledgeBases}
      isStreaming={false}
      isVisualizeMode={false}
      capabilityNeedsConfig={false}
      capabilityConfigConfirmed={false}
      onRequestConfigConfirm={() => {}}
      capabilities={[activeCap]}
      onSetCapMenuOpen={() => {}}
      onSetSpaceMenuOpen={setSpaceOpen}
      onToggleKB={() => {}}
      onSelectLLM={() => {}}
      onSelectNotebookPicker={() => {}}
      onSelectBookPicker={() => {}}
      onSelectHistoryPicker={() => {}}
      onSelectAgentsPicker={() => {}}
      onSelectQuestionBankPicker={() => {}}
      onSelectPersonaPicker={() => {}}
      onSelectMemoryPicker={() => {}}
      onClearPersona={() => {}}
      onToggleMemoryFile={() => {}}
      onSend={() => {}}
      onRemoveAttachment={() => {}}
      onRemoveHistory={() => {}}
      onRemoveAgent={() => {}}
      onRemoveBookReference={() => {}}
      onRemoveNotebook={() => {}}
      onRemoveQuestion={() => {}}
      onDragEnter={() => {}}
      onDragLeave={() => {}}
      onDragOver={() => {}}
      onDrop={() => {}}
      onPaste={() => {}}
      onAddFiles={onAddFiles}
      onSelectCapability={() => {}}
      onCancelStreaming={() => {}}
    />
  );
}

it("keeps knowledge base entry available with 'No KB' summary when knowledge bases are empty", async () => {
  render(<Harness knowledgeBases={[]} />);
  fireEvent.click(screen.getByRole("button", { name: "Resources" }));

  const kbButton = await screen.findByRole("button", { name: /Knowledge.*No KB/ });
  expect(kbButton).toBeInTheDocument();

  fireEvent.click(kbButton);
  expect(screen.getByText("No knowledge bases available")).toBeInTheDocument();
  expect(screen.getByText("Create your first knowledge base")).toBeInTheDocument();
});

it("displays 'Default' summary and lists knowledge bases when configured", async () => {
  render(<Harness knowledgeBases={[{ name: "Chemistry" }]} />);
  fireEvent.click(screen.getByRole("button", { name: "Resources" }));

  const kbButton = await screen.findByRole("button", { name: /Knowledge.*Default/ });
  expect(kbButton).toBeInTheDocument();

  fireEvent.click(kbButton);
  expect(screen.getByText("Chemistry")).toBeInTheDocument();
});

it("shows the selected knowledge base beside Resources instead of above the input", () => {
  render(
    <Harness
      knowledgeBases={[{ name: "Chemistry" }]}
      selectedKnowledgeBases={["Chemistry"]}
    />,
  );

  // One chip, in the toolbar; the row above the textarea no longer repeats it.
  expect(screen.getAllByText("Chemistry")).toHaveLength(1);
  const chip = screen.getByRole("button", { name: "Chemistry" });
  fireEvent.click(chip);

  const dialog = document.querySelector('[role="dialog"]')
  expect(dialog).not.toBeNull()
  expect(dialog?.textContent).toContain("Chemistry")
});

it("shows the context breakdown when a measured budget arrives", async () => {
  const { rerender } = render(<Harness />);
  expect(screen.queryByLabelText("contextBudget.chipAria")).not.toBeInTheDocument();

  rerender(
    <Harness contextBudget={{ window: 100, used_tokens: 25, free_tokens: 75, segments: [] }} />,
  );
  const chip = await screen.findByRole("button", { name: "contextBudget.chipAria" });
  expect(chip).toHaveTextContent("25%");
  fireEvent.click(chip);
  expect(screen.getByRole("dialog", { name: "contextBudget.title" })).toBeInTheDocument();
  fireEvent.keyDown(document, { key: "Escape" });
  expect(chip).toHaveAttribute("aria-expanded", "false");
});

it("opens the task picker from Resources and returns to the list on Escape", async () => {
  render(<Harness onDraftTaskIdsChange={vi.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Resources" }));
  const tasks = await screen.findByRole("button", { name: /tasks\.linked/ });
  expect(screen.queryByLabelText("tasks.search")).not.toBeInTheDocument();

  fireEvent.click(tasks);
  const search = await screen.findByRole("textbox", { name: "tasks.search" });
  fireEvent.keyDown(search, { key: "Escape" });
  expect(await screen.findByRole("button", { name: /tasks\.linked/ })).toBeInTheDocument();
});

it("opens the rear camera from a focusable button and accepts the same photo after cancellation", async () => {
  const onAddFiles = vi.fn();
  const {container} = render(<Harness onAddFiles={onAddFiles} />);
  fireEvent.click(screen.getByRole("button", {name: "Resources"}));
  const button = await screen.findByRole("button", {name: "Take photo"});
  button.focus();
  expect(button).toHaveFocus();
  const input = container.querySelector<HTMLInputElement>('input[capture="environment"]')!;
  const click = vi.spyOn(input, "click");
  fireEvent.click(button);
  expect(click).toHaveBeenCalledOnce();
  const photo = new File(["image"], "photo.jpg", {type: "image/jpeg"});
  for (const files of [[photo], [], [photo]]) fireEvent.change(input, {target: { files }});
  expect(onAddFiles.mock.calls).toEqual([[[photo]], [[photo]]]);
});
