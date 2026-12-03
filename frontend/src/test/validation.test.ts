import { buildUrl } from "../api/client";
import { registerSchema } from "../features/auth/RegisterPage";
import { startupSchema, validateFile } from "../features/startups/startupSchema";

describe("registerSchema", () => {
  it("accepts valid data", () => {
    const result = registerSchema.safeParse({
      full_name: "Гульназ",
      email: "g@demo.kz",
      password: "Strong123",
      confirm: "Strong123",
    });
    expect(result.success).toBe(true);
  });

  it("rejects weak password and mismatch", () => {
    const result = registerSchema.safeParse({ full_name: "Г", email: "bad", password: "abc", confirm: "xyz" });
    expect(result.success).toBe(false);
    const fields = result.success ? [] : result.error.issues.map((i) => i.path[0]);
    expect(fields).toEqual(expect.arrayContaining(["full_name", "email", "password"]));
  });
});

describe("startupSchema", () => {
  it("requires problem and solution of 10+ chars", () => {
    const result = startupSchema.safeParse({
      title: "Test",
      problem: "коротко",
      solution: "",
      market: "",
      business_model: "",
      team: "",
      stage: "idea",
    });
    expect(result.success).toBe(false);
  });
});

describe("validateFile", () => {
  it("allows pdf and pptx only", () => {
    expect(validateFile(new File(["x"], "deck.pdf"))).toBeNull();
    expect(validateFile(new File(["x"], "deck.PPTX"))).toBeNull();
    expect(validateFile(new File(["x"], "deck.docx"))).toMatch(/PDF или PPTX/);
  });

  it("rejects big files", () => {
    const big = new File([new Uint8Array(11 * 1024 * 1024)], "deck.pdf");
    expect(validateFile(big)).toMatch(/больше/);
  });
});

describe("buildUrl", () => {
  it("skips empty params", () => {
    expect(buildUrl("/startups", { q: "", page: 2, status: undefined })).toBe("/api/startups?page=2");
  });
});
