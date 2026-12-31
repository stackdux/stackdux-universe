// @vitest-environment jsdom
import { render, screen, fireEvent } from "@testing-library/react";
import { it, expect, vi } from "vitest";
import { List } from "@/components/universe/panels";
import { defaultFilters } from "@/features/github/model";
import { data } from "./fixtures";
it("lets keyboard users select a repository by its accessible name", () => {
  const d = data(),
    choose = vi.fn(),
    set = vi.fn();
  render(
    <List
      data={d}
      results={d.repos}
      filters={defaultFilters}
      choose={choose}
      set={set}
    />,
  );
  fireEvent.change(screen.getByLabelText("Search repositories"), {
    target: { value: "repo-1" },
  });
  expect(set).toHaveBeenCalledWith({ ...defaultFilters, query: "repo-1" });
  fireEvent.click(screen.getByRole("button", { name: /repo-2/ }));
  expect(choose).toHaveBeenCalledWith(2);
});
