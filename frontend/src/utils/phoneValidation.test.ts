import { describe, expect, it } from "vitest";
import {
  isValidPeruvianPhone,
  PERUVIAN_PHONE_REGEX,
  PHONE_ERROR_MESSAGE,
  validatePeruvianPhone,
} from "./phoneValidation";

describe("validatePeruvianPhone (^9[0-9]{8}$)", () => {
  it("acepta números de celular peruanos válidos de 9 dígitos que inician con 9", () => {
    for (const valid of ["900000000", "987654321", "999999999", "912345678"]) {
      expect(PERUVIAN_PHONE_REGEX.test(valid)).toBe(true);
      expect(isValidPeruvianPhone(valid)).toBe(true);
      expect(validatePeruvianPhone(valid, false)).toEqual({
        isValid: true,
        status: "valid",
        message: "",
      });
      expect(validatePeruvianPhone(valid, true)).toEqual({
        isValid: true,
        status: "valid",
        message: "",
      });
    }
  });

  it("detecta de inmediato un primer dígito distinto de 9", () => {
    for (const invalid of ["8", "812345678", "123456789", "012345678"]) {
      expect(isValidPeruvianPhone(invalid)).toBe(false);
      expect(validatePeruvianPhone(invalid, false)).toEqual({
        isValid: false,
        status: "invalid",
        message: PHONE_ERROR_MESSAGE,
      });
    }
  });

  it("detecta de inmediato letras y caracteres especiales sin truncar", () => {
    for (const invalid of [
      "98765432a",
      "9a",
      "abc",
      "987-654-321",
      "+51987654321",
      "987 654 321",
      "98765432!",
    ]) {
      expect(isValidPeruvianPhone(invalid)).toBe(false);
      expect(validatePeruvianPhone(invalid, false)).toEqual({
        isValid: false,
        status: "invalid",
        message: PHONE_ERROR_MESSAGE,
      });
    }
  });

  it("detecta de inmediato más de 9 dígitos pegados o ingresados sin truncar silenciosamente", () => {
    for (const tooLong of ["9876543210", "912345678901"]) {
      expect(isValidPeruvianPhone(tooLong)).toBe(false);
      expect(validatePeruvianPhone(tooLong, false)).toEqual({
        isValid: false,
        status: "invalid",
        message: PHONE_ERROR_MESSAGE,
      });
    }
  });

  it("valida números incompletos o vacíos al salir del campo o intentar guardar", () => {
    for (const incomplete of ["", "9", "98765", "98765432"]) {
      expect(isValidPeruvianPhone(incomplete)).toBe(false);
      expect(validatePeruvianPhone(incomplete, false)).toEqual({
        isValid: false,
        status: "idle",
        message: "",
      });
      expect(validatePeruvianPhone(incomplete, true)).toEqual({
        isValid: false,
        status: "invalid",
        message: PHONE_ERROR_MESSAGE,
      });
    }
  });
});
