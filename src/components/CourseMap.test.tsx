import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import type { CourseListItem } from "@/lib/types";
import { emptyFilters } from "@/lib/search";
import CourseMap, { chipCount } from "./CourseMap";

const base = { credits: "4", language: "English", subject: "Math", subCategory: null, gradRequirement: null, publishedDescription: null };
const LIST: CourseListItem[] = [
  { ...base, code: "A10", grade: "10", title: "A", category: "Ministry" },
  { ...base, code: "B10", grade: "10", title: "B", category: "Ministry" },
  { ...base, code: "C11", grade: "11", title: "C", category: "Locally Developed", language: "French" },
];

afterEach(() => cleanup());

describe("chipCount", () => {
  it("returns 0 for empty groups and at least 1 otherwise", () => {
    expect(chipCount(0, 10)).toBe(0);
    expect(chipCount(1, 10_000)).toBe(1);
  });
  it("gives the largest group the full stack", () => {
    expect(chipCount(500, 500)).toBe(10);
  });
});

describe("CourseMap", () => {
  it("shows one column per grade with its count", () => {
    render(<CourseMap courses={LIST} filters={emptyFilters} onToggle={() => {}} />);
    expect(screen.getByRole("button", { name: /^Grade 10: 2 courses/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Grade 11: 1 courses/ })).toBeInTheDocument();
  });

  it("calls onToggle with the dimension and value when a column is clicked", () => {
    const onToggle = vi.fn();
    render(<CourseMap courses={LIST} filters={emptyFilters} onToggle={onToggle} />);
    fireEvent.click(screen.getByRole("button", { name: /^Grade 11:/ }));
    expect(onToggle).toHaveBeenCalledWith("grades", "11");
  });

  it("switches grouping via tabs", () => {
    render(<CourseMap courses={LIST} filters={emptyFilters} onToggle={() => {}} />);
    fireEvent.click(screen.getByRole("tab", { name: "By category" }));
    expect(screen.getByRole("button", { name: /^Ministry: 2 courses/ })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "By category" })).toHaveAttribute("aria-selected", "true");
  });

  it("marks selected columns as pressed and respects other filters", () => {
    render(
      <CourseMap
        courses={LIST}
        filters={{ ...emptyFilters, grades: ["10"], languages: ["English"] }}
        onToggle={() => {}}
      />
    );
    expect(screen.getByRole("button", { name: /^Grade 10:/ })).toHaveAttribute("aria-pressed", "true");
    // The French grade-11 course is excluded by the language filter
    expect(screen.queryByRole("button", { name: /^Grade 11:/ })).not.toBeInTheDocument();
  });
});
