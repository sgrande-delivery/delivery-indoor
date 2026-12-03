import { SECURE_FIELD_PLACEHOLDER_VAR } from '../SecureField';

export function readFieldStyle(containerId: string): Record<string, string> {
  const container = document.getElementById(containerId);

  if (container === null) {
    return {};
  }

  const computed = getComputedStyle(container);
  const style: Record<string, string> = {
    color: computed.color,
    fontFamily: computed.fontFamily,
    fontSize: computed.fontSize,
    fontWeight: computed.fontWeight,
  };
  const placeholderColor = getComputedStyle(container.parentElement ?? container)
    .getPropertyValue(SECURE_FIELD_PLACEHOLDER_VAR)
    .trim();

  if (placeholderColor !== '') {
    style.placeholderColor = placeholderColor;
  }

  return style;
}
