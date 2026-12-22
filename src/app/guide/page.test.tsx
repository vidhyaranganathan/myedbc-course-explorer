import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup, within } from "@testing-library/react";
import GuidePage from "./page";
import { filtersFromParams } from "@/lib/search";
import { CATEGORY_GLOSSARY } from "@/components/courses/categories";

afterEach(() => cleanup());

describe("GuidePage", () => {
  it("links to the finder filtered to a real category name", () => {
    render(<GuidePage />);
    const href = screen.getByRole("link", { name: "Browse external credentials" }).getAttribute("href")!;
    const { categories } = filtersFromParams(new URL(href, "http://localhost").searchParams);
    expect(categories).toEqual(["External Credential"]);
    expect(CATEGORY_GLOSSARY.map((c) => c.name)).toContain(categories[0]);
  });

  it("explains every course category and says Locally Developed does not count", () => {
    render(<GuidePage />);
    for (const { name } of CATEGORY_GLOSSARY) {
      expect(screen.getByText(name, { selector: "dt" })).toBeInTheDocument();
    }
    const row = screen.getByText("Locally Developed", { selector: "dt" }).parentElement!;
    expect(within(row).getByText(/not toward the 28 elective credits/)).toBeInTheDocument();
  });
});
