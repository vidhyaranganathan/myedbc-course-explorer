import { describe, it, expect } from "vitest";
import { creditOptions, formatCredits, formatSubject, formatTitle } from "./display";

const title = (t: string, gradRequirement: string | null = null) => formatTitle({ title: t, gradRequirement });

describe("formatSubject", () => {
  it("drops the number, the capitals and the source's typo", () => {
    expect(formatSubject("13 EDUCATION")).toBe("Education");
    expect(formatSubject("50 VISUAL AND PERFORMING ARTS")).toBe("Visual and Performing Arts");
    expect(formatSubject("19 HOME ECONOMICS.")).toBe("Home Economics");
    expect(formatSubject("38 PHILOSOPY AND RELIGION")).toBe("Philosophy and Religion");
    expect(formatSubject("Mathematics")).toBe("Mathematics");
  });
});

describe("formatTitle", () => {
  it.each([
    ["20TH CENTURY WORLD HISTORY 12", "20th Century World History 12"],
    ["WORKPLACE MATHEMATICS 11", "Workplace Mathematics 11"],
    ["IB ENGLISH LITERATURE A (HL) 11", "IB English Literature A (HL) 11"],
    ["AP COMPUTER SCIENCE A 12", "AP Computer Science A 12"],
    ["ALEXANDER COL SCIENCE & HEALTH 12C", "Alexander College Science & Health 12C"],
    ["B.C. INST OF TECHNOLOGY BUSINESS 12M", "B.C. Institute of Technology Business 12M"],
    ["ÉDUCATION AU CHOIX DE CARRIÈRE ET DE VIE", "Éducation au Choix de Carrière et de Vie"],
    ["HISTOIRE DE L'ART 12", "Histoire de l'Art 12"],
    ["L'ÉDUCATION PHYSIQUE 10", "L'Éducation Physique 10"],
    ["Explore: Trades Sampler (BCIT) 12A", "Explore: Trades Sampler (BCIT) 12A"],
  ])("%s", (input, expected) => expect(title(input)).toBe(expected));

  it("leaves First Nations language names as published", () => {
    expect(title("SENĆOŦEN 11", "Indigenous-focused 10, 11 or 12,Elective")).toBe("SENĆOŦEN 11");
    expect(title("ENGLISH FIRST PEOPLES 12", "Language Arts 12,Indigenous-focused 10, 11 or 12,Elective")).toBe("English First Peoples 12");
  });
});

describe("credits", () => {
  it("reads and words the options", () => {
    expect(creditOptions("1,2,4")).toEqual([1, 2, 4]);
    expect(creditOptions(null)).toEqual([]);
    expect(formatCredits("1,2,4")).toBe("1, 2 or 4 credits");
    expect(formatCredits("1")).toBe("1 credit");
    expect(formatCredits("4")).toBe("4 credits");
    expect(formatCredits(null)).toBeNull();
  });
});
