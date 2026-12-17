export const PERUVIAN_PHONE_REGEX = /^9[0-9]{8}$/;

export const PHONE_ERROR_MESSAGE =
  "Datos erróneos. El número de celular debe comenzar por 9 y contener exactamente 9 dígitos";

export type PhoneValidationStatus = "idle" | "valid" | "invalid";

export interface PhoneValidationResult {
  isValid: boolean;
  status: PhoneValidationStatus;
  message: string;
}

export function isValidPeruvianPhone(value: string): boolean {
  return PERUVIAN_PHONE_REGEX.test(value);
}

/**
 * Validates a Peruvian mobile phone number (^9[0-9]{8}$):
 * - Immediately flags letters, special characters, wrong leading digit, or >9 digits
 *   without silently truncating pasted or typed input.
 * - Flags empty or incomplete (<9 digits) values once `validateLength` is true
 *   (on blur or submit attempt).
 */
export function validatePeruvianPhone(
  value: string,
  validateLength = false,
): PhoneValidationResult {
  if (PERUVIAN_PHONE_REGEX.test(value)) {
    return { isValid: true, status: "valid", message: "" };
  }

  if (value.length > 0) {
    const hasInvalidChars = /[^0-9]/.test(value);
    const wrongLeadingDigit = value[0] !== "9";
    const exceedsMaxLength = value.length > 9;
    if (hasInvalidChars || wrongLeadingDigit || exceedsMaxLength) {
      return {
        isValid: false,
        status: "invalid",
        message: PHONE_ERROR_MESSAGE,
      };
    }
  }

  if (validateLength) {
    return {
      isValid: false,
      status: "invalid",
      message: PHONE_ERROR_MESSAGE,
    };
  }

  return { isValid: false, status: "idle", message: "" };
}
