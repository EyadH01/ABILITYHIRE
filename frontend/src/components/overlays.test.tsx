import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { accessibilityProblems, renderWithApp } from "../test/renderWithApp";
import { Button } from "./Button";
import { ConfirmDialog } from "./ConfirmDialog";
import { SidePanel } from "./SidePanel";
import { Tabs } from "./Tabs";
import { useToasts } from "./useToasts";

function PanelExample() {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Button onPress={() => setIsOpen(true)}>Open</Button>
      <SidePanel title="Filters" isOpen={isOpen} onOpenChange={setIsOpen}>
        <p>Content</p>
      </SidePanel>
    </>
  );
}

function ToastExample() {
  const { showToast } = useToasts();
  return (
    <button type="button" onClick={() => showToast("success", `Saved ${Math.random()}`)}>
      Save
    </button>
  );
}

describe("SidePanel", () => {
  it("is a named dialog that keeps and returns focus", async () => {
    renderWithApp(<PanelExample />);
    const opener = screen.getByRole("button", { name: "Open" });
    await userEvent.click(opener);
    const dialog = screen.getByRole("dialog", { name: "Filters" });
    expect(dialog.contains(document.activeElement)).toBe(true);
    await userEvent.tab();
    await userEvent.tab();
    expect(dialog.contains(document.activeElement)).toBe(true);
    expect(await accessibilityProblems()).toEqual([]);
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(opener));
  });

  it("closes from its button", async () => {
    renderWithApp(<PanelExample />);
    await userEvent.click(screen.getByRole("button", { name: "Open" }));
    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("ConfirmDialog", () => {
  const renderDialog = () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    renderWithApp(
      <ConfirmDialog
        title="Delete job?"
        message="You cannot undo this."
        confirmLabel="Delete job"
        isDangerous
        isOpen
        onConfirm={onConfirm}
        onCancel={onCancel}
      />,
    );
    return { onConfirm, onCancel };
  };

  it("asks by name and runs the chosen action", async () => {
    const { onConfirm, onCancel } = renderDialog();
    expect(screen.getByRole("alertdialog", { name: "Delete job?" })).toBeTruthy();
    expect(await accessibilityProblems()).toEqual([]);
    await userEvent.click(screen.getByRole("button", { name: "Delete job" }));
    expect(onConfirm).toHaveBeenCalledOnce();
    expect(onCancel).not.toHaveBeenCalled();
  });

  it.each(["button", "Escape"])("cancels with %s", async (way) => {
    const { onConfirm, onCancel } = renderDialog();
    if (way === "button") await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    else await userEvent.keyboard("{Escape}");
    expect(onCancel).toHaveBeenCalledOnce();
    expect(onConfirm).not.toHaveBeenCalled();
  });
});

describe("toasts", () => {
  it("are announced politely, stay until dismissed and never pile up", async () => {
    renderWithApp(<ToastExample />);
    const status = screen.getByRole("status", { name: "Messages" });
    for (let count = 0; count < 5; count += 1)
      await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(status.querySelectorAll("p")).toHaveLength(3);
    const [dismiss] = screen.getAllByRole("button", { name: "Dismiss message" });
    if (dismiss) await userEvent.click(dismiss);
    expect(status.querySelectorAll("p")).toHaveLength(2);
    expect(await accessibilityProblems()).toEqual([]);
  });
});

describe("Tabs", () => {
  it("moves with the arrow keys", async () => {
    renderWithApp(
      <Tabs
        label="Views"
        items={[
          { id: "list", label: "List", content: "All places" },
          { id: "map", label: "Map", content: "The map" },
        ]}
      />,
    );
    await userEvent.click(screen.getByRole("tab", { name: "List" }));
    await userEvent.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "Map", selected: true })).toBeTruthy();
    expect(screen.getByRole("tabpanel").textContent).toBe("The map");
    expect(await accessibilityProblems()).toEqual([]);
  });
});
