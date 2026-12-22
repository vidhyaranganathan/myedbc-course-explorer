import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, fireEvent, cleanup, within } from "@testing-library/react";
import MyCredits from "./MyCredits";
import { filtersFromParams } from "@/lib/search";
import { REQUIREMENTS } from "@/lib/requirements";

const KEY = "bc-course-finder:plan";
const science = { id: "s", code: "s", title: "Chemistry 11", grade: "11", credits: 4, creditOptions: [2, 4], gradRequirement: "Science 11 or 12,Elective", status: "planned" };
const store = (entries: object[]) => window.localStorage.setItem(KEY, JSON.stringify({ entries, assessments: [] }));
const stored = () => JSON.parse(window.localStorage.getItem(KEY)!);

beforeEach(() => window.localStorage.clear());
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe("MyCredits", () => {
  it("links every open requirement to a matching finder filter", () => {
    render(<MyCredits />);
    const links = screen.getAllByRole("link", { name: /^Find .+ courses$/ });
    const ids = links.map((l) => filtersFromParams(new URL(l.getAttribute("href")!, "http://x").searchParams).requirements[0]);
    expect(ids).toEqual(REQUIREMENTS.map((r) => r.id));
  });

  it("moves credits from planned to done, and remembers it", () => {
    store([science]);
    render(<MyCredits />);
    expect(screen.getByText(/4 more planned/)).toBeInTheDocument();
    fireEvent.click(within(screen.getByRole("group", { name: "Status of Chemistry 11" })).getByRole("button", { name: "Done" }));
    expect(screen.getByRole("progressbar", { name: "Total credits" })).toHaveAttribute("aria-valuenow", "4");
    expect(stored().entries[0].status).toBe("done");
  });

  it("changes credits and shows what is still missing", () => {
    store([science]);
    render(<MyCredits />);
    fireEvent.change(screen.getByLabelText("Credits for Chemistry 11"), { target: { value: "2" } });
    expect(screen.getByText("2 credits left")).toBeInTheDocument();
  });

  it("adds a typed-in course as an elective, and removes it", () => {
    render(<MyCredits />);
    fireEvent.click(screen.getByRole("button", { name: /not on this site/ }));
    fireEvent.change(screen.getByLabelText("Course name"), { target: { value: "  Yoga 11 " } });
    fireEvent.click(screen.getByRole("button", { name: "Add course" }));
    expect(stored().entries).toMatchObject([{ title: "Yoga 11", code: null, credits: 4 }]);
    fireEvent.click(screen.getByRole("button", { name: "Remove Yoga 11" }));
    expect(stored().entries).toEqual([]);
  });

  it("clears only after confirming", () => {
    store([science]);
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    render(<MyCredits />);
    fireEvent.click(screen.getByRole("button", { name: "Clear all" }));
    expect(stored().entries).toHaveLength(1);
    confirm.mockReturnValue(true);
    fireEvent.click(screen.getByRole("button", { name: "Clear all" }));
    expect(stored().entries).toHaveLength(0);
  });

  it("warns when the browser will not store the list", () => {
    store([science]);
    render(<MyCredits />);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("blocked"); });
    fireEvent.click(screen.getByLabelText("Grade 10 Literacy Assessment"));
    expect(screen.getByRole("alert")).toHaveTextContent(/blocking storage/);
    expect(screen.getByLabelText("Grade 10 Literacy Assessment")).toBeChecked();
  });
});
