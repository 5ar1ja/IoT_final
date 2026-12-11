import { describe, expect, it } from "vitest";
import { extractDrfErrors } from "./client";

describe("extractDrfErrors", () => {
  it("extracts detail message", () => {
    const res = extractDrfErrors({ detail: "Invalid credentials" });
    expect(res.message).toBe("Invalid credentials");
  });

  it("extracts nested DRF field errors", () => {
    const res = extractDrfErrors({
      profile: { weight_kg: ["Weight must be between 20 and 400 kg."] },
    });
    expect(res.message).toBe("Weight must be between 20 and 400 kg.");
    expect(res.fieldErrors["profile.weight_kg"]).toEqual([
      "Weight must be between 20 and 400 kg.",
    ]);
  });
});
