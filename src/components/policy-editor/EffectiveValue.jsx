import React from "react";
import Form from "react-bootstrap/Form";
import { getDeepStateProperty } from "../../utils/deepstate";
import { EffectiveValueColumn } from "./EffectiveValueColumn";
import { t } from "../../i18n";

/** Effective value column: booleans as Yes/No, arrays joined by commas, objects as JSON. */
export function displayPolicyValue(v) {
  if (v === undefined || v === null) return "";
  if (typeof v === "boolean") return v ? t("Yes") : t("No");
  if (Array.isArray(v)) return v.join(", ");
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
}

export function EffectiveValue(component, policyField) {
  const dsp = getDeepStateProperty(component, "resolved.definition." + policyField, undefined);

  return (
    <EffectiveValueColumn>
      <Form.Group>
        <Form.Control
          data-testid={"effective-" + policyField}
          size="sm"
          value={displayPolicyValue(getDeepStateProperty(component, "resolved.effective." + policyField, undefined))}
          readOnly={true}
        />
        <Form.Text data-testid={"definition-" + policyField}>{component.policyDefinitionPoint(dsp)}</Form.Text>
      </Form.Group>
    </EffectiveValueColumn>
  );
}
