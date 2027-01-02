import React from "react";
import Form from "react-bootstrap/Form";
import { getDeepStateProperty } from "../../utils/deepstate";
import { EffectiveValueColumn } from "./EffectiveValueColumn";

export function EffectiveBooleanValue(component, policyField, defaultValue = false) {
  const dsp = getDeepStateProperty(component, "resolved.definition." + policyField, undefined);

  return (
    <EffectiveValueColumn>
      <Form.Group>
        <Form.Check
          data-testid={"effective-" + policyField}
          size="sm"
          checked={getDeepStateProperty(component, "resolved.effective." + policyField, defaultValue)}
          readOnly={true}
        />
        <Form.Text data-testid={"definition-" + policyField}>{component.policyDefinitionPoint(dsp)}</Form.Text>
      </Form.Group>
    </EffectiveValueColumn>
  );
}
