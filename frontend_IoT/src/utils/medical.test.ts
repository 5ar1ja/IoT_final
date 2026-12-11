import { describe, expect, it } from "vitest";
import {
  calculateBmi,
  calculateMap,
  calculatePulsePressure,
  classifyBloodPressure,
  generateEspTelemetrySample,
  summarizePpi,
} from "./medical";

describe("classifyBloodPressure", () => {
  it("classifies all 6 backend BP categories accurately", () => {
    expect(classifyBloodPressure(85, 58)).toBe("hypotension");
    expect(classifyBloodPressure(115, 75)).toBe("normal");
    expect(classifyBloodPressure(125, 76)).toBe("elevated");
    expect(classifyBloodPressure(135, 82)).toBe("hypertension_1");
    expect(classifyBloodPressure(150, 95)).toBe("hypertension_2");
    expect(classifyBloodPressure(185, 110)).toBe("crisis");
    expect(classifyBloodPressure(160, 125)).toBe("crisis");
  });
});

describe("cardiac metrics", () => {
  it("computes MAP and pulse pressure matching backend formula", () => {
    expect(calculateMap(120, 80)).toBe(93);
    expect(calculatePulsePressure(120, 80)).toBe(40);
    expect(calculatePulsePressure(70, 90)).toBe(0);
  });

  it("computes BMI and PPI summary", () => {
    expect(calculateBmi(75, 175)).toBe(24.5);
    expect(calculateBmi(null, 175)).toBeNull();

    const ppi = summarizePpi([800, 820, 790, 850]);
    expect(ppi).toEqual({
      beatsCount: 4,
      minMs: 790,
      maxMs: 850,
      avgMs: 815,
      spreadMs: 60,
    });
    expect(summarizePpi([])).toBeNull();
  });

  it("generates valid ESP8266 demo telemetry", () => {
    const sample = generateEspTelemetrySample(75, false);
    expect(sample.ppi_ms.length).toBe(24);
    expect(sample.oscillation_wave.length).toBe(96);
    expect(sample.ppi_ms.every((v) => v >= 100 && v <= 5000)).toBe(true);
  });
});
